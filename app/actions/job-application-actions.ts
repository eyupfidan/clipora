"use server";

import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { isJobApplicationStatus } from "@/lib/jobs/application-status";

type JobApplicationResult = { ok: true } | { ok: false; error: string };

const MAX_NOTE_LENGTH = 5000;

export async function setJobListingStatus(jobListingId: string, status: string | null): Promise<JobApplicationResult> {
  const userId = await requireUserId();
  const listing = await prisma.jobListing.findUnique({
    where: { id: jobListingId },
    select: { id: true, externalId: true, title: true, institution: true, applyUrl: true }
  });
  if (!listing) return { ok: false, error: "NOT_FOUND" };

  if (status === null) {
    await prisma.jobApplication.deleteMany({ where: { userId, externalId: listing.externalId } });
  } else {
    if (!isJobApplicationStatus(status)) return { ok: false, error: "INVALID_STATUS" };
    const snapshot = { title: listing.title, institution: listing.institution, applyUrl: listing.applyUrl, jobListingId: listing.id };
    await prisma.jobApplication.upsert({
      where: { userId_externalId: { userId, externalId: listing.externalId } },
      create: { userId, externalId: listing.externalId, status, ...snapshot },
      update: { status, ...snapshot }
    });
  }

  revalidatePath("/work");
  return { ok: true };
}

export async function updateJobApplication(
  applicationId: string,
  changes: { status?: string; note?: string }
): Promise<JobApplicationResult> {
  const userId = await requireUserId();
  const data: { status?: string; note?: string } = {};
  if (changes.status !== undefined) {
    if (!isJobApplicationStatus(changes.status)) return { ok: false, error: "INVALID_STATUS" };
    data.status = changes.status;
  }
  if (changes.note !== undefined) data.note = changes.note.slice(0, MAX_NOTE_LENGTH);

  const { count } = await prisma.jobApplication.updateMany({ where: { id: applicationId, userId }, data });
  if (count === 0) return { ok: false, error: "NOT_FOUND" };

  revalidatePath("/work");
  return { ok: true };
}

export async function removeJobApplication(applicationId: string): Promise<JobApplicationResult> {
  const userId = await requireUserId();
  const { count } = await prisma.jobApplication.deleteMany({ where: { id: applicationId, userId } });
  if (count === 0) return { ok: false, error: "NOT_FOUND" };

  revalidatePath("/work");
  return { ok: true };
}
