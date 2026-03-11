import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MatchIndicator } from "./match-indicator";
import { MapPin, Clock, Building2 } from "lucide-react";
import { formatSalary, formatDistanceToNow } from "@/lib/format";

interface JobCardProps {
  job: {
    id: string;
    title: string;
    company: string;
    location: string;
    remote: string;
    salaryMin: number | null;
    salaryMax: number | null;
    salaryCurrency: string | null;
    employmentType: string;
    postedAt: Date | null;
    matchScore?: number | null;
  };
}

const employmentLabels: Record<string, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  FREELANCE: "Freelance",
};

const remoteLabels: Record<string, string> = {
  REMOTE: "Remote",
  HYBRID: "Hybrid",
  ONSITE: "On-site",
  FLEXIBLE: "Flexible",
};

export function JobCard({ job }: JobCardProps) {
  return (
    <Link href={`/jobs/${job.id}`}>
      <Card className="transition-all hover:shadow-md hover:border-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <div className="flex-1 min-w-0">
              <h3 className="font-medium truncate">{job.title}</h3>
              <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{job.company}</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  <span>{job.location}</span>
                </div>
                <Badge variant="outline" className="text-xs font-normal">
                  {remoteLabels[job.remote] || job.remote}
                </Badge>
                <Badge variant="secondary" className="text-xs font-normal">
                  {employmentLabels[job.employmentType] || job.employmentType}
                </Badge>
              </div>
              <div className="mt-3 flex items-center gap-3">
                {(job.salaryMin || job.salaryMax) && (
                  <span className="text-sm font-medium text-foreground">
                    {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency || "USD")}
                  </span>
                )}
                {job.postedAt && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {formatDistanceToNow(job.postedAt)}
                  </span>
                )}
              </div>
            </div>
            {job.matchScore !== null && job.matchScore !== undefined && (
              <MatchIndicator score={job.matchScore} />
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
