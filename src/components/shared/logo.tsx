import Link from "next/link";
import { Zap } from "lucide-react";

interface LogoProps {
  collapsed?: boolean;
}

export function Logo({ collapsed }: LogoProps) {
  return (
    <Link href="/" className="flex items-center gap-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
        <Zap className="h-4 w-4 text-primary-foreground" />
      </div>
      {!collapsed && (
        <span className="text-lg font-semibold tracking-tight">ApplyFlow</span>
      )}
    </Link>
  );
}
