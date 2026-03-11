import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

interface UsageMeterProps {
  applicationsUsed: number;
  applicationsLimit: number;
  tailorsUsed: number;
  tailorsLimit: number;
  tierName: string;
}

export function UsageMeter({
  applicationsUsed,
  applicationsLimit,
  tailorsUsed,
  tailorsLimit,
  tierName,
}: UsageMeterProps) {
  const appPercent =
    applicationsLimit === -1
      ? 0
      : Math.min((applicationsUsed / applicationsLimit) * 100, 100);

  const tailorPercent =
    tailorsLimit === -1
      ? 0
      : Math.min((tailorsUsed / tailorsLimit) * 100, 100);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Usage This Month</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Applications</span>
            <span className="font-medium">
              {applicationsUsed} /{" "}
              {applicationsLimit === -1 ? "\u221e" : applicationsLimit}
            </span>
          </div>
          <Progress value={appPercent} className="h-2" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Resume Tailors</span>
            <span className="font-medium">
              {tailorsUsed} /{" "}
              {tailorsLimit === -1 ? "\u221e" : tailorsLimit}
            </span>
          </div>
          <Progress value={tailorPercent} className="h-2" />
        </div>

        {tierName === "Starter" && (
          <Button asChild variant="outline" className="w-full" size="sm">
            <Link href="/subscription">
              Upgrade plan <ArrowUpRight className="ml-1 h-3 w-3" />
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
