import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/shared/page-header";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { RecentApplications } from "@/components/dashboard/recent-applications";
import { UsageMeter } from "@/components/dashboard/usage-meter";

export const metadata = { title: "Overview" };

export default async function OverviewPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [applicationCount, subscription, recentApps] = await Promise.all([
    db.application.count({
      where: { userId: session.user.id },
    }),
    db.subscription.findUnique({
      where: { userId: session.user.id },
      include: { tier: true },
    }),
    db.application.findMany({
      where: { userId: session.user.id },
      include: { job: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const resumeCount = await db.resume.count({
    where: { userId: session.user.id },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${session.user.name?.split(" ")[0] || "there"}`}
        description="Here's what's happening with your job search"
      />

      <StatsCards
        applications={applicationCount}
        resumes={resumeCount}
        applicationsLimit={subscription?.tier.applicationsPerMonth ?? 1}
        applicationsUsed={subscription?.applicationsUsed ?? 0}
        tierName={subscription?.tier.name ?? "Starter"}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentApplications applications={recentApps} />
        </div>
        <div>
          <UsageMeter
            applicationsUsed={subscription?.applicationsUsed ?? 0}
            applicationsLimit={subscription?.tier.applicationsPerMonth ?? 1}
            tailorsUsed={subscription?.resumeTailorsUsed ?? 0}
            tailorsLimit={subscription?.tier.resumeTailorsPerMonth ?? 1}
            tierName={subscription?.tier.name ?? "Starter"}
          />
        </div>
      </div>
    </div>
  );
}
