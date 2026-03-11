"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function updateApplicationStatus(
  applicationId: string,
  status: string
) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const application = await db.application.findFirst({
    where: { id: applicationId, userId: session.user.id },
  });
  if (!application) throw new Error("Not found");

  await db.$transaction([
    db.application.update({
      where: { id: applicationId },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: { status: status as any },
    }),
    db.applicationEvent.create({
      data: {
        applicationId,
        type: "STATUS_CHANGED",
        note: `Status changed to ${status.toLowerCase().replace("_", " ")}`,
      },
    }),
  ]);

  revalidatePath("/applications");
}

export async function addApplicationNote(
  applicationId: string,
  note: string
) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const application = await db.application.findFirst({
    where: { id: applicationId, userId: session.user.id },
  });
  if (!application) throw new Error("Not found");

  await db.applicationEvent.create({
    data: {
      applicationId,
      type: "NOTE_ADDED",
      note,
    },
  });

  revalidatePath(`/applications/${applicationId}`);
}
