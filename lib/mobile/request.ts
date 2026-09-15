import "server-only";

export async function parseMobilePayload<T>(request: Request): Promise<{ payload: T | null; formData?: FormData }> {
  if (request.headers.get("content-type")?.toLowerCase().includes("multipart/form-data")) {
    const formData = await request.formData();
    const raw = formData.get("payload");
    if (typeof raw !== "string") return { payload: null, formData };
    try { return { payload: JSON.parse(raw) as T, formData }; }
    catch { return { payload: null, formData }; }
  }
  return { payload: await request.json().catch(() => null) as T | null };
}

export function stringArray(value: unknown) {
  return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string"))] : [];
}
