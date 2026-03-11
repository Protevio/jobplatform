import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDistanceToNow } from "@/lib/format";
import { Send, Building2 } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Applications" };

const statusColors: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  TAILORING: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300",
  READY: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  APPLIED: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  VIEWED: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300",
  INTERVIEWING: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  OFFERED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300",
  ACCEPTED: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
  WITHDRAWN: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
};

const statusLabels: Record<string, string> = {
  DRAFT: "Draft",
  TAILORING: "Tailoring",
  READY: "Ready",
  APPLIED: "Applied",
  VIEWED: "Viewed",
  INTERVIEWING: "Interviewing",
  OFFERED: "Offered",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

export default async function ApplicationsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const applications = await db.application.findMany({
    where: { userId: session.user.id },
    include: { job: true },
    orderBy: { createdAt: "desc" },
  });

  const grouped = applications.reduce(
    (acc, app) => {
      const group =
        app.status === "APPLIED" || app.status === "VIEWED"
          ? "active"
          : app.status === "INTERVIEWING" || app.status === "OFFERED"
            ? "interviewing"
            : app.status === "ACCEPTED" || app.status === "REJECTED" || app.status === "WITHDRAWN"
              ? "closed"
              : "pending";
      acc[group].push(app);
      return acc;
    },
    { pending: [], active: [], interviewing: [], closed: [] } as Record<
      string,
      typeof applications
    >
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Applications"
        description={`${applications.length} total applications`}
      />

      {applications.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-center">
          <Send className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-muted-foreground">
            No applications yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Start by{" "}
            <Link
              href="/jobs"
              className="font-medium text-primary hover:underline"
            >
              finding jobs
            </Link>{" "}
            that match your skills
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {(
            [
              { key: "pending", label: "Pending" },
              { key: "active", label: "Active" },
              { key: "interviewing", label: "Interviewing" },
              { key: "closed", label: "Closed" },
            ] as const
          ).map(
            ({ key, label }) =>
              grouped[key].length > 0 && (
                <div key={key}>
                  <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    {label} ({grouped[key].length})
                  </h2>
                  <div className="space-y-2">
                    {grouped[key].map((app) => (
                      <Link key={app.id} href={`/applications/${app.id}`}>
                        <Card className="transition-colors hover:bg-accent/50">
                          <CardContent className="flex items-center justify-between py-4">
                            <div className="flex items-center gap-4 min-w-0">
                              <div className="rounded-lg bg-primary/10 p-2">
                                <Building2 className="h-4 w-4 text-primary" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium">
                                  {app.job.title}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {app.job.company} &middot; {app.job.location}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <Badge
                                variant="secondary"
                                className={statusColors[app.status] || ""}
                              >
                                {statusLabels[app.status] || app.status}
                              </Badge>
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {formatDistanceToNow(app.createdAt)}
                              </span>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>
              )
          )}
        </div>
      )}
    </div>
  );
}
