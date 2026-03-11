"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function checkSubscriptionLimit(
  action: "application" | "tailor"
) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const subscription = await db.subscription.findUnique({
    where: { userId: session.user.id },
    include: { tier: true },
  });

  if (!subscription) throw new Error("No subscription found");

  const limit =
    action === "application"
      ? subscription.tier.applicationsPerMonth
      : subscription.tier.resumeTailorsPerMonth;

  const used =
    action === "application"
      ? subscription.applicationsUsed
      : subscription.resumeTailorsUsed;

  if (limit !== -1 && used >= limit) {
    return {
      allowed: false,
      limit,
      used,
      tierName: subscription.tier.name,
    };
  }

  return {
    allowed: true,
    remaining: limit === -1 ? Infinity : limit - used,
  };
}

export async function incrementUsage(action: "application" | "tailor") {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  if (action === "application") {
    await db.subscription.update({
      where: { userId: session.user.id },
      data: { applicationsUsed: { increment: 1 } },
    });
  } else {
    await db.subscription.update({
      where: { userId: session.user.id },
      data: { resumeTailorsUsed: { increment: 1 } },
    });
  }
}
