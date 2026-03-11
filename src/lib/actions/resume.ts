"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import fs from "fs";

export async function setDefaultResume(resumeId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const resume = await db.resume.findUnique({ where: { id: resumeId } });
  if (!resume || resume.userId !== session.user.id) throw new Error("Not found");

  await db.resume.updateMany({
    where: { userId: session.user.id },
    data: { isDefault: false },
  });

  await db.resume.update({
    where: { id: resumeId },
    data: { isDefault: true },
  });

  revalidatePath("/resume");
}

export async function deleteResume(resumeId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const resume = await db.resume.findUnique({ where: { id: resumeId } });
  if (!resume || resume.userId !== session.user.id) throw new Error("Not found");

  // Delete file from disk
  try {
    if (fs.existsSync(resume.fileUrl)) {
      fs.unlinkSync(resume.fileUrl);
    }
  } catch {
    // File may already be deleted
  }

  await db.resume.delete({ where: { id: resumeId } });
  revalidatePath("/resume");
}
