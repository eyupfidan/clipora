"use server";

import { requireUserId } from "@/lib/auth/current-user";
import {
  DEFAULT_JOB_SETTINGS,
  getJobSettings,
  updateJobSettings,
  type JobSettingsData
} from "@/lib/jobs/settings";

export type JobSettingsActionResult =
  | { ok: true; settings: JobSettingsData }
  | { ok: false; error: string };

export async function getJobSettingsAction(): Promise<JobSettingsActionResult> {
  try {
    await requireUserId();
    const settings = await getJobSettings();
    return { ok: true, settings };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unauthorized";
    return { ok: false, error: message };
  }
}

export async function updateJobSettingsAction(
  data: Partial<JobSettingsData>
): Promise<JobSettingsActionResult> {
  try {
    await requireUserId();
    const settings = await updateJobSettings(data);
    return { ok: true, settings };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update settings";
    return { ok: false, error: message };
  }
}

export async function resetJobSettingsAction(): Promise<JobSettingsActionResult> {
  try {
    await requireUserId();
    const settings = await updateJobSettings(DEFAULT_JOB_SETTINGS);
    return { ok: true, settings };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to reset settings";
    return { ok: false, error: message };
  }
}
