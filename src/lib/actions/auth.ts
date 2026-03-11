"use server";

import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { signupSchema } from "@/lib/validations/auth";
import { signIn } from "@/lib/auth";

export async function registerUser(formData: FormData) {
  const rawData = {
    name: formData.get("name") as string,
    email: formData.get("email") as string,
    password: formData.get("password") as string,
    confirmPassword: formData.get("confirmPassword") as string,
  };

  const validated = signupSchema.safeParse(rawData);
  if (!validated.success) {
    return { error: validated.error.errors[0].message };
  }

  const { name, email, password } = validated.data;

  const existingUser = await db.user.findUnique({ where: { email } });
  if (existingUser) {
    return { error: "An account with this email already exists" };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash,
      emailVerified: new Date(),
    },
  });

  // Create profile
  await db.profile.create({
    data: { userId: user.id },
  });

  // Assign Starter tier
  const starterTier = await db.subscriptionTier.findUnique({
    where: { slug: "starter" },
  });

  if (starterTier) {
    await db.subscription.create({
      data: {
        userId: user.id,
        tierId: starterTier.id,
        status: "ACTIVE",
        currentPeriodStart: new Date(),
      },
    });
  }

  // Auto sign in after registration
  await signIn("credentials", {
    email,
    password,
    redirect: false,
  });

  return { success: true };
}
