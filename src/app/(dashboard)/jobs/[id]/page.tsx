import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/shared/page-header";
import { MatchIndicator } from "@/components/jobs/match-indicator";
import { calculateMatchScore } from "@/lib/services/job-matcher";
import { formatSalary, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  MapPin,
  Building2,
  Clock,
  DollarSign,
  Briefcase,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function JobDetailPage({ params }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;

  const job = await db.job.findUnique({ where: { id } });
  if (!job) notFound();

  const [profile, defaultResume] = await Promise.all([
    db.profile.findUnique({ where: { userId: session.user.id } }),
    db.resume.findFirst({ where: { userId: session.user.id, isDefault: true } }),
  ]);

  const userSkills = [...(profile?.skills || []), ...(defaultResume?.skills || [])];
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

  const existingApplication = await db.application.findUnique({
    where: { userId_jobId: { userId: session.user.id, jobId: job.id } },
  });

  return (
    <div className="space-y-6">
      <PageHeader title={job.title}>
        <div className="flex gap-2">
          {!existingApplication && (
            <Button asChild>
              <Link href={`/jobs/${job.id}?tailor=true`}>
                <Sparkles className="mr-2 h-4 w-4" />
                Tailor & Apply
              </Link>
            </Button>
          )}
          {job.sourceUrl && job.sourceUrl !== "#" && (
            <Button variant="outline" asChild>
              <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer">
                View Original <ExternalLink className="ml-2 h-3 w-3" />
              </a>
            </Button>
          )}
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Job Description</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap">
                {job.description}
              </div>
            </CardContent>
          </Card>

          {job.requirements.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Requirements</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {job.requirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      {req}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {job.skills.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Required Skills</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((skill) => {
                    const hasSkill = userSkills
                      .map((s) => s.toLowerCase())
                      .includes(skill.toLowerCase());
                    return (
                      <Badge
                        key={skill}
                        variant={hasSkill ? "default" : "outline"}
                        className={hasSkill ? "" : "opacity-60"}
                      >
                        {skill}
                        {hasSkill && " \u2713"}
                      </Badge>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <MatchIndicator score={match.score} size="lg" />
                <p className="mt-2 text-sm font-medium">Match Score</p>
                <Separator className="my-4" />
                <div className="w-full space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Skills</span>
                    <span className="font-medium">{match.breakdown.skillMatch}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Experience</span>
                    <span className="font-medium">{match.breakdown.experienceMatch}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Location</span>
                    <span className="font-medium">{match.breakdown.locationMatch}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Salary</span>
                    <span className="font-medium">{match.breakdown.salaryMatch}%</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center gap-3">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Company</p>
                  <p className="text-sm font-medium">{job.company}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Location</p>
                  <p className="text-sm font-medium">{job.location}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Type</p>
                  <p className="text-sm font-medium">
                    {job.employmentType.replace("_", " ")} &middot;{" "}
                    {job.remote}
                  </p>
                </div>
              </div>
              {(job.salaryMin || job.salaryMax) && (
                <div className="flex items-center gap-3">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Salary</p>
                    <p className="text-sm font-medium">
                      {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency || "USD")}
                    </p>
                  </div>
                </div>
              )}
              {job.postedAt && (
                <div className="flex items-center gap-3">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Posted</p>
                    <p className="text-sm font-medium">{formatDate(job.postedAt)}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {existingApplication && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="pt-6 text-center">
                <p className="text-sm font-medium text-primary">
                  You&apos;ve already applied
                </p>
                <Button variant="outline" size="sm" className="mt-2" asChild>
                  <Link href={`/applications/${existingApplication.id}`}>
                    View Application
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
