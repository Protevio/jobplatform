import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { calculateMatchScore } from "@/lib/services/job-matcher";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [profile, defaultResume] = await Promise.all([
    db.profile.findUnique({ where: { userId: session.user.id } }),
    db.resume.findFirst({
      where: { userId: session.user.id, isDefault: true },
    }),
  ]);

  if (!profile) {
    return NextResponse.json({ jobs: [] });
  }

  const userSkills = [
    ...(profile.skills || []),
    ...(defaultResume?.skills || []),
  ];

  const jobs = await db.job.findMany({
    where: { isActive: true },
    orderBy: { postedAt: "desc" },
    take: 50,
  });

  const scored = jobs
    .map((job) => {
      const result = calculateMatchScore(
        {
          skills: userSkills,
          yearsExperience: profile.yearsExperience,
          desiredRole: profile.desiredRole,
          location: profile.location,
          remotePreference: profile.remotePreference,
          desiredSalaryMin: profile.desiredSalaryMin,
          desiredSalaryMax: profile.desiredSalaryMax,
        },
        {
          skills: job.skills,
          requirements: job.requirements,
          experienceLevel: job.experienceLevel,
          title: job.title,
          location: job.location,
          remote: job.remote,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
        }
      );
      return { ...job, matchScore: result.score, breakdown: result.breakdown };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  return NextResponse.json({ jobs: scored });
}
