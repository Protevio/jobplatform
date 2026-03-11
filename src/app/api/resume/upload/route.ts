import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { parseResume } from "@/lib/services/resume-parser";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (file.type !== "application/pdf") {
    return NextResponse.json({ error: "Only PDF files are accepted" }, { status: 400 });
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File size must be under 5MB" }, { status: 400 });
  }

  // Check resume limit based on subscription
  const subscription = await db.subscription.findUnique({
    where: { userId: session.user.id },
    include: { tier: true },
  });

  const currentResumeCount = await db.resume.count({
    where: { userId: session.user.id },
  });

  if (subscription && subscription.tier.maxResumes !== -1 && currentResumeCount >= subscription.tier.maxResumes) {
    return NextResponse.json(
      { error: `Your ${subscription.tier.name} plan allows up to ${subscription.tier.maxResumes} resume(s). Please upgrade to upload more.` },
      { status: 403 }
    );
  }

  const userDir = path.join(UPLOAD_DIR, session.user.id);
  await mkdir(userDir, { recursive: true });

  const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
  const filePath = path.join(userDir, fileName);

  const bytes = await file.arrayBuffer();
  await writeFile(filePath, Buffer.from(bytes));

  // Parse the resume
  let parsed = { rawText: "", skills: [] as string[], parsedContent: {} };
  try {
    parsed = await parseResume(filePath);
  } catch {
    // Parsing failed, continue with empty parsed data
  }

  const isFirst = currentResumeCount === 0;

  const resume = await db.resume.create({
    data: {
      userId: session.user.id,
      fileName: file.name,
      fileUrl: filePath,
      fileSize: file.size,
      mimeType: file.type,
      isDefault: isFirst,
      rawText: parsed.rawText,
      skills: parsed.skills,
      parsedContent: parsed.parsedContent,
    },
  });

  return NextResponse.json(resume);
}
