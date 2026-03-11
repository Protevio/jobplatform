import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { searchJobs } from "@/lib/services/job-aggregator";
import { calculateMatchScore } from "@/lib/services/job-matcher";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q") || "software engineer";
  const location = searchParams.get("location") || undefined;
  const remote = searchParams.get("remote") === "true" ? true : undefined;
  const datePosted = searchParams.get("datePosted") || undefined;
  const employmentType = searchParams.get("employmentType") || undefined;
  const page = parseInt(searchParams.get("page") || "1");

  const { jobs, totalResults } = await searchJobs({
    query,
    location,
    page,
    remote,
    datePosted,
    employmentType,
  });

  // Cache jobs in database
  for (const job of jobs) {
    try {
      await db.job.upsert({
        where: {
          externalId_source: {
            externalId: job.externalId,
            source: job.source,
          },
        },
        create: {
          externalId: job.externalId,
          source: job.source,
          sourceUrl: job.sourceUrl,
          title: job.title,
          company: job.company,
          companyLogo: job.companyLogo,
          location: job.location,
          remote: job.remote,
          description: job.description,
          requirements: job.requirements,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          salaryCurrency: job.salaryCurrency,
          employmentType: job.employmentType,
          experienceLevel: job.experienceLevel,
          skills: job.skills,
          benefits: job.benefits,
          postedAt: job.postedAt,
        },
        update: {
          title: job.title,
          description: job.description,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          updatedAt: new Date(),
        },
      });
    } catch {
      // Skip duplicates or errors
    }
  }

  // Calculate match scores if user is authenticated
  const session = await auth();
  let jobsWithScores = jobs.map((job) => ({ ...job, matchScore: null as number | null }));

  if (session?.user?.id) {
    const [profile, defaultResume] = await Promise.all([
      db.profile.findUnique({ where: { userId: session.user.id } }),
      db.resume.findFirst({ where: { userId: session.user.id, isDefault: true } }),
    ]);

    if (profile || defaultResume) {
      const userSkills = [
        ...(profile?.skills || []),
        ...(defaultResume?.skills || []),
      ];

      jobsWithScores = jobs.map((job) => {
        const match = calculateMatchScore(
          {
            skills: userSkills,
            yearsExperience: profile?.yearsExperience,
            desiredRole: profile?.desiredRole,
            location: profile?.location,
            remotePreference: profile?.remotePreference,
            desiredSalaryMin: profile?.desiredSalaryMin,
            desiredSalaryMax: profile?.desiredSalaryMax,
          },
          job
        );
        return { ...job, matchScore: match.score };
      });
    }
  }

  return NextResponse.json({
    jobs: jobsWithScores,
    totalResults,
    page,
  });
}
