import { cn } from "@/lib/utils";

interface MatchIndicatorProps {
  score: number;
  size?: "sm" | "lg";
}

export function MatchIndicator({ score, size = "sm" }: MatchIndicatorProps) {
  const color =
    score >= 80
      ? "text-green-600 dark:text-green-400"
      : score >= 50
        ? "text-amber-600 dark:text-amber-400"
        : "text-red-500 dark:text-red-400";

  const bgColor =
    score >= 80
      ? "bg-green-100 dark:bg-green-900/30"
      : score >= 50
        ? "bg-amber-100 dark:bg-amber-900/30"
        : "bg-red-100 dark:bg-red-900/30";

  const dimensions = size === "lg" ? "h-16 w-16" : "h-10 w-10";
  const textSize = size === "lg" ? "text-lg font-bold" : "text-xs font-semibold";

  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-full",
        dimensions,
        bgColor,
        color
      )}
      title={`${score}% match`}
    >
      <span className={textSize}>{score}%</span>
    </div>
  );
}
