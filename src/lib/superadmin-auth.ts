import crypto from "crypto";
import { cookies } from "next/headers";
import { UnauthorizedError } from "@/lib/auth";

export const SUPERADMIN_COOKIE_NAME = "styleskill_superadmin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export interface SuperAdminSessionPayload {
  email: string;
  role: "SUPERADMIN";
  exp: number;
}

function getSecret(): string {
  return process.env.AUTH_SECRET || "citario-dev-secret-change-in-production-8f4d2c1b9e";
}

export function getSuperAdminEnvCredentials() {
  return {
    email: (process.env.SUPERADMIN_EMAIL || "dueno@styleskill.com").trim().toLowerCase(),
    password: process.env.SUPERADMIN_PASSWORD || "styleskill2026",
  };
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifySuperAdminCredentials(email: string, password: string): boolean {
  const expected = getSuperAdminEnvCredentials();
  const normalizedInputEmail = email.trim().toLowerCase();
  return (
    safeEqualText(normalizedInputEmail, expected.email) &&
    safeEqualText(password, expected.password)
  );
}

export function signSuperAdminSession(email: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload: SuperAdminSessionPayload = {
    email: email.trim().toLowerCase(),
    role: "SUPERADMIN",
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSecret())
    .update(`sa:${encoded}`)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifySuperAdminSession(
  token: string | undefined | null
): SuperAdminSessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSecret())
      .update(`sa:${encoded}`)
      .digest("base64url");
    const sigBuf = Buffer.from(signature, "utf8");
    const expBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SuperAdminSessionPayload;
    if (
      !decoded ||
      decoded.role !== "SUPERADMIN" ||
      typeof decoded.exp !== "number" ||
      decoded.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function getSuperAdminSession(): Promise<SuperAdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SUPERADMIN_COOKIE_NAME)?.value;
  return verifySuperAdminSession(token);
}

export async function requireSuperAdminSession(): Promise<SuperAdminSessionPayload> {
  const session = await getSuperAdminSession();
  if (!session) {
    throw new UnauthorizedError("Debes iniciar sesión como Propietario de StyleSkill.");
  }
  return session;
}

export async function setSuperAdminCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SUPERADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSuperAdminCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SUPERADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}
