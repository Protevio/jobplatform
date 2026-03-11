import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { TIERS, formatPrice, getLimitDisplay } from "@/config/subscription-tiers";
import { Check, Crown, Zap } from "lucide-react";

export const metadata = { title: "Subscription" };

export default async function SubscriptionPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const subscription = await db.subscription.findUnique({
    where: { userId: session.user.id },
    include: { tier: true },
  });

  const currentTierSlug = subscription?.tier.slug || "starter";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription"
        description="Manage your plan and usage"
      />

      {/* Current Plan */}
      {subscription && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Current Plan</CardTitle>
              <Badge variant="secondary" className="bg-primary/10 text-primary">
                <Crown className="mr-1 h-3 w-3" />
                {subscription.tier.name}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Applications</span>
                  <span className="font-medium">
                    {subscription.applicationsUsed} /{" "}
                    {getLimitDisplay(subscription.tier.applicationsPerMonth)}
                  </span>
                </div>
                <Progress
                  value={
                    subscription.tier.applicationsPerMonth === -1
                      ? 0
                      : (subscription.applicationsUsed /
                          subscription.tier.applicationsPerMonth) *
                        100
                  }
                  className="h-2"
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Resume Tailors</span>
                  <span className="font-medium">
                    {subscription.resumeTailorsUsed} /{" "}
                    {getLimitDisplay(subscription.tier.resumeTailorsPerMonth)}
                  </span>
                </div>
                <Progress
                  value={
                    subscription.tier.resumeTailorsPerMonth === -1
                      ? 0
                      : (subscription.resumeTailorsUsed /
                          subscription.tier.resumeTailorsPerMonth) *
                        100
                  }
                  className="h-2"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pricing Table */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Available Plans</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {TIERS.map((tier) => {
            const isCurrent = tier.slug === currentTierSlug;
            return (
              <Card
                key={tier.slug}
                className={
                  tier.highlighted
                    ? "border-primary shadow-md"
                    : isCurrent
                      ? "border-primary/50"
                      : ""
                }
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{tier.name}</CardTitle>
                    {tier.highlighted && (
                      <Badge className="bg-primary text-primary-foreground">
                        Popular
                      </Badge>
                    )}
                    {isCurrent && (
                      <Badge variant="outline">Current</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {tier.description}
                  </p>
                  <div className="mt-2">
                    <span className="text-3xl font-bold">
                      {formatPrice(tier.priceMonthly)}
                    </span>
                    {tier.priceMonthly > 0 && (
                      <span className="text-sm text-muted-foreground">
                        /month
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <Separator className="mb-4" />
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary" />
                      {getLimitDisplay(tier.applicationsPerMonth)} applications/month
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary" />
                      {getLimitDisplay(tier.resumeTailorsPerMonth)} resume tailors/month
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary" />
                      {getLimitDisplay(tier.maxResumes)} resumes
                    </li>
                    {tier.jobAlertsEnabled && (
                      <li className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary" />
                        Job alerts
                      </li>
                    )}
                    {tier.coverLetterGeneration && (
                      <li className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary" />
                        Cover letter generation
                      </li>
                    )}
                    {tier.priorityMatching && (
                      <li className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary" />
                        Priority matching
                      </li>
                    )}
                    {tier.analyticsEnabled && (
                      <li className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary" />
                        Analytics
                      </li>
                    )}
                    {tier.apiAccess && (
                      <li className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary" />
                        API access
                      </li>
                    )}
                  </ul>
                  <div className="mt-6">
                    {isCurrent ? (
                      <Button variant="outline" className="w-full" disabled>
                        Current Plan
                      </Button>
                    ) : tier.priceMonthly === 0 ? (
                      <Button variant="outline" className="w-full" disabled>
                        Free
                      </Button>
                    ) : (
                      <Button
                        className={
                          tier.highlighted
                            ? "w-full"
                            : "w-full"
                        }
                        variant={tier.highlighted ? "default" : "outline"}
                      >
                        <Zap className="mr-1 h-3 w-3" />
                        Upgrade
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
