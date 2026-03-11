import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";

interface Props {
  params: Promise<{ id: string }>;
}

const statusColors: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  APPLIED: "bg-green-100 text-green-700",
  INTERVIEWING: "bg-purple-100 text-purple-700",
  OFFERED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
};

export default async function ApplicationDetailPage({ params }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;

  const application = await db.application.findUnique({
    where: { id },
    include: {
      job: true,
      events: { orderBy: { createdAt: "desc" } },
      tailoredResume: true,
    },
  });

  if (!application || application.userId !== session.user.id) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/applications">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <PageHeader title={application.job.title}>
          <Badge
            variant="secondary"
            className={statusColors[application.status] || ""}
          >
            {application.status.toLowerCase().replace("_", " ")}
          </Badge>
        </PageHeader>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Application Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {application.events.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No events yet
                </p>
              ) : (
                <div className="space-y-4">
                  {application.events.map((event) => (
                    <div
                      key={event.id}
                      className="flex items-start gap-3 border-l-2 border-primary/20 pl-4"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {event.type.replace("_", " ").toLowerCase()}
                        </p>
                        {event.note && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {event.note}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDate(event.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {application.notes && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">
                  {application.notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6 space-y-3">
              <div>
                <p className="text-xs text-muted-foreground">Company</p>
                <p className="text-sm font-medium">{application.job.company}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Location</p>
                <p className="text-sm font-medium">{application.job.location}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Applied</p>
                <p className="text-sm font-medium">
                  {application.appliedAt
                    ? formatDate(application.appliedAt)
                    : "Not yet applied"}
                </p>
              </div>
              {application.job.sourceUrl && application.job.sourceUrl !== "#" && (
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <a
                    href={application.job.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View Job Posting{" "}
                    <ExternalLink className="ml-1 h-3 w-3" />
                  </a>
                </Button>
              )}
              <Button variant="outline" size="sm" className="w-full" asChild>
                <Link href={`/jobs/${application.job.id}`}>
                  View Job Details
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
