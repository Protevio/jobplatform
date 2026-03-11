import { Card, CardContent } from "@/components/ui/card";
import { FileText, Send, Target, Crown } from "lucide-react";

interface StatsCardsProps {
  applications: number;
  resumes: number;
  applicationsLimit: number;
  applicationsUsed: number;
  tierName: string;
}

export function StatsCards({
  applications,
  resumes,
  applicationsLimit,
  applicationsUsed,
  tierName,
}: StatsCardsProps) {
  const stats = [
    {
      title: "Total Applications",
      value: applications,
      icon: Send,
      description: "All time",
    },
    {
      title: "This Month",
      value: applicationsUsed,
      icon: Target,
      description:
        applicationsLimit === -1
          ? "Unlimited"
          : `of ${applicationsLimit} allowed`,
    },
    {
      title: "Resumes",
      value: resumes,
      icon: FileText,
      description: "Uploaded",
    },
    {
      title: "Current Plan",
      value: tierName,
      icon: Crown,
      description: "Active",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.title}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{stat.title}</p>
                <p className="mt-1 text-2xl font-semibold">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stat.description}
                </p>
              </div>
              <div className="rounded-lg bg-primary/10 p-3">
                <stat.icon className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
