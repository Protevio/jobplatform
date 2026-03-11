import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { formatDistanceToNow } from "@/lib/format";
import { Send } from "lucide-react";

interface RecentApplicationsProps {
  applications: Array<{
    id: string;
    status: string;
    createdAt: Date;
    job: {
      title: string;
      company: string;
    };
  }>;
}

const statusColors: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  TAILORING:
    "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300",
  READY: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  APPLIED:
    "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  INTERVIEWING:
    "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  OFFERED:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
  WITHDRAWN:
    "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
};

export function RecentApplications({
  applications,
}: RecentApplicationsProps) {
  if (applications.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Applications</CardTitle>
          <CardDescription>
            Your recent job applications will appear here
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Send className="mb-3 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              No applications yet. Start by{" "}
              <Link
                href="/jobs"
                className="font-medium text-primary hover:underline"
              >
                browsing jobs
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Recent Applications</CardTitle>
        <CardDescription>
          Your latest job applications
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {applications.map((app) => (
            <Link
              key={app.id}
              href={`/applications/${app.id}`}
              className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-accent/50"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {app.job.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {app.job.company}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge
                  variant="secondary"
                  className={statusColors[app.status] || ""}
                >
                  {app.status.toLowerCase().replace("_", " ")}
                </Badge>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatDistanceToNow(app.createdAt)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
