import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkSubscriptionLimit, incrementUsage } from "@/lib/actions/subscription";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limitCheck = await checkSubscriptionLimit("application");
  if (!limitCheck.allowed) {
    return NextResponse.json(
      { error: "You've reached your monthly application limit. Upgrade your plan to continue.", ...limitCheck },
      { status: 403 }
    );
  }

  const { jobId, tailoredResumeId, coverLetter } = await req.json();

  const job = await db.job.findUnique({ where: { id: jobId } });
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  // Check for existing application
  const existing = await db.application.findUnique({
    where: { userId_jobId: { userId: session.user.id, jobId } },
  });
  if (existing) {
    return NextResponse.json(
      { error: "You've already applied to this job" },
      { status: 409 }
    );
  }

  const application = await db.application.create({
    data: {
      userId: session.user.id,
      jobId,
      tailoredResumeId: tailoredResumeId || null,
      coverLetter: coverLetter || null,
      status: "APPLIED",
      appliedAt: new Date(),
      events: {
        create: {
          type: "SUBMITTED",
          note: "Application submitted via ApplyFlow",
        },
      },
    },
    include: { job: true },
  });

  await incrementUsage("application");

  return NextResponse.json(application);
}
