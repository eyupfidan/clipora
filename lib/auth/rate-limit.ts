import { consumeRateLimit } from "@/lib/jobs/rate-limit";

type HeaderSource = Headers | Record<string, string | string[] | undefined> | null | undefined;

type AuthAttemptKind = "login" | "register" | "password-reset";

const fifteenMinutes = 15 * 60 * 1000;
const oneHour = 60 * 60 * 1000;

const limits: Record<AuthAttemptKind, { ip: [number, number]; email?: [number, number] }> = {
  login: { ip: [20, fifteenMinutes], email: [10, fifteenMinutes] },
  register: { ip: [5, oneHour] },
  "password-reset": { ip: [5, fifteenMinutes], email: [3, oneHour] }
};

function readHeader(source: HeaderSource, name: string) {
  if (!source) return "";
  if (typeof (source as Headers).get === "function") {
    return (source as Headers).get(name) ?? "";
  }
  const value = (source as Record<string, string | string[] | undefined>)[name];
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export function getClientIp(source: HeaderSource) {
  const forwardedFor = readHeader(source, "x-forwarded-for").split(",")[0]?.trim();
  return (
    readHeader(source, "cf-connecting-ip").trim() ||
    readHeader(source, "x-real-ip").trim() ||
    forwardedFor ||
    "unknown"
  );
}

export function consumeAuthAttempt(kind: AuthAttemptKind, ip: string, email?: string) {
  const limit = limits[kind];
  const ipResult = consumeRateLimit(`auth:${kind}:ip:${ip}`, ...limit.ip);
  if (!ipResult.allowed) return ipResult;

  if (limit.email && email) {
    return consumeRateLimit(`auth:${kind}:email:${email}`, ...limit.email);
  }

  return ipResult;
}
