import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  if (!stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      if (userId && session.subscription) {
        const stripeSubscription = await stripe.subscriptions.retrieve(
          session.subscription as string
        );
        const priceId = stripeSubscription.items.data[0]?.price.id;

        const tier = await db.subscriptionTier.findFirst({
          where: {
            OR: [
              { stripePriceIdMonthly: priceId },
              { stripePriceIdYearly: priceId },
            ],
          },
        });

        if (tier) {
          await db.subscription.upsert({
            where: { userId },
            update: {
              tierId: tier.id,
              stripeCustomerId: session.customer as string,
              stripeSubscriptionId: session.subscription as string,
              stripePriceId: priceId,
              status: "ACTIVE",
              currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
              currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
              applicationsUsed: 0,
              resumeTailorsUsed: 0,
            },
            create: {
              userId,
              tierId: tier.id,
              stripeCustomerId: session.customer as string,
              stripeSubscriptionId: session.subscription as string,
              stripePriceId: priceId,
              status: "ACTIVE",
              currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
              currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
            },
          });
        }
      }
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const dbSub = await db.subscription.findFirst({
        where: { stripeSubscriptionId: sub.id },
      });

      if (dbSub) {
        const priceId = sub.items.data[0]?.price.id;
        const tier = await db.subscriptionTier.findFirst({
          where: {
            OR: [
              { stripePriceIdMonthly: priceId },
              { stripePriceIdYearly: priceId },
            ],
          },
        });

        await db.subscription.update({
          where: { id: dbSub.id },
          data: {
            tierId: tier?.id || dbSub.tierId,
            stripePriceId: priceId,
            status: sub.status === "active" ? "ACTIVE" : "PAST_DUE",
            currentPeriodStart: new Date(sub.current_period_start * 1000),
            currentPeriodEnd: new Date(sub.current_period_end * 1000),
            cancelAtPeriodEnd: sub.cancel_at_period_end,
          },
        });
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const dbSub = await db.subscription.findFirst({
        where: { stripeSubscriptionId: sub.id },
      });

      if (dbSub) {
        const starterTier = await db.subscriptionTier.findUnique({
          where: { slug: "starter" },
        });

        if (starterTier) {
          await db.subscription.update({
            where: { id: dbSub.id },
            data: {
              tierId: starterTier.id,
              status: "CANCELED",
              stripeSubscriptionId: null,
              stripePriceId: null,
              applicationsUsed: 0,
              resumeTailorsUsed: 0,
            },
          });
        }
      }
      break;
    }

    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;
      if (invoice.subscription) {
        const dbSub = await db.subscription.findFirst({
          where: { stripeSubscriptionId: invoice.subscription as string },
        });
        if (dbSub) {
          await db.subscription.update({
            where: { id: dbSub.id },
            data: {
              applicationsUsed: 0,
              resumeTailorsUsed: 0,
              periodResetAt: new Date(),
            },
          });
        }
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
