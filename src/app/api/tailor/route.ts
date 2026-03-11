import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { tailorResume } from "@/lib/services/cv-tailor";
import { checkSubscriptionLimit, incrementUsage } from "@/lib/actions/subscription";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limitCheck = await checkSubscriptionLimit("tailor");
  if (!limitCheck.allowed) {
    return NextResponse.json(
      { error: `You've reached your monthly limit. Upgrade your plan to continue.`, ...limitCheck },
      { status: 403 }
    );
  }

  const { resumeId, jobId } = await req.json();

  const [resume, job] = await Promise.all([
    db.resume.findFirst({ where: { id: resumeId, userId: session.user.id } }),
    db.job.findUnique({ where: { id: jobId } }),
  ]);

  if (!resume || !job) {
    return NextResponse.json({ error: "Resume or job not found" }, { status: 404 });
  }

  if (!resume.rawText) {
    return NextResponse.json({ error: "Resume has not been parsed yet" }, { status: 400 });
  }

  // Check if already tailored
  const existing = await db.tailoredResume.findUnique({
    where: { resumeId_jobId: { resumeId, jobId } },
  });

  if (existing && existing.status === "COMPLETED") {
    return NextResponse.json(existing);
  }

  // Create or update tailored resume record
  const tailoredRecord = await db.tailoredResume.upsert({
    where: { resumeId_jobId: { resumeId, jobId } },
    update: { status: "PROCESSING" },
    create: {
      resumeId,
      jobId,
      status: "PROCESSING",
      matchScore: 0,
      tailoredContent: {},
      suggestions: [],
    },
  });

  try {
    const result = await tailorResume(
      resume.rawText,
      job.title,
      job.description,
      job.skills,
      job.requirements
    );

    const updated = await db.tailoredResume.update({
      where: { id: tailoredRecord.id },
      data: {
        status: "COMPLETED",
        matchScore: result.matchScore / 100,
        tailoredContent: {
          summary: result.tailoredSummary,
          skills: result.tailoredSkills,
          experience: result.tailoredExperience,
          keywords: result.keywords,
        },
        suggestions: result.suggestions,
      },
    });

    await incrementUsage("tailor");
    return NextResponse.json(updated);
  } catch (error) {
    await db.tailoredResume.update({
      where: { id: tailoredRecord.id },
      data: { status: "FAILED" },
    });
    console.error("Tailoring failed:", error);
    return NextResponse.json({ error: "Tailoring failed" }, { status: 500 });
  }
}
