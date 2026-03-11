import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/shared/page-header";
import { JobFilters } from "@/components/jobs/job-filters";
import { JobCard } from "@/components/jobs/job-card";
import { searchJobs } from "@/lib/services/job-aggregator";
import { calculateMatchScore } from "@/lib/services/job-matcher";
import { Search } from "lucide-react";

export const metadata = { title: "Jobs" };

interface Props {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}

export default async function JobsPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const params = await searchParams;
  const query = params.q || "software engineer";
  const location = params.location;
  const remote = params.remote === "remote" ? true : undefined;

  const { jobs } = await searchJobs({
    query,
    location,
    remote,
    employmentType: params.type?.toUpperCase(),
  });

  // Cache and get match scores
  const [profile, defaultResume] = await Promise.all([
    db.profile.findUnique({ where: { userId: session.user.id } }),
    db.resume.findFirst({ where: { userId: session.user.id, isDefault: true } }),
  ]);

  const userSkills = [...(profile?.skills || []), ...(defaultResume?.skills || [])];

  // Upsert jobs to DB and calculate scores
  const jobsWithData = await Promise.all(
    jobs.map(async (job) => {
      let dbJob;
      try {
        dbJob = await db.job.upsert({
          where: {
            externalId_source: { externalId: job.externalId, source: job.source },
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
          update: { updatedAt: new Date() },
        });
      } catch {
        return null;
      }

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

      return { ...dbJob, matchScore: match.score };
    })
  );

  const validJobs = jobsWithData.filter(Boolean).sort((a, b) => (b!.matchScore || 0) - (a!.matchScore || 0));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Find Jobs"
        description="Search and discover jobs matched to your skills"
      />

      <JobFilters />

      {validJobs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-center">
          <Search className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-muted-foreground">
            No jobs found
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try adjusting your search or filters
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {validJobs.map((job) => (
            <JobCard key={job!.id} job={job!} />
          ))}
        </div>
      )}
    </div>
  );
}
