"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function toggleSaveJob(jobId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const existing = await db.savedJob.findUnique({
    where: {
      userId_jobId: { userId: session.user.id, jobId },
    },
  });

  if (existing) {
    await db.savedJob.delete({ where: { id: existing.id } });
  } else {
    await db.savedJob.create({
      data: { userId: session.user.id, jobId },
    });
  }

  revalidatePath("/jobs");
}
