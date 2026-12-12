import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/**
 * Assigner access: one passcode (REPORT_ADMIN_PASSCODE) unlocks the dashboard.
 * A single shared passcode for the assigners; there are no user accounts.
 * The cookie holds an HMAC of the passcode, so changing the passcode signs everyone out.
 */
const COOKIE = "gr_assigner";
const COOKIE_PATH = "/assigners"; // the referee side never receives it

function secret(): string | null {
  const pass = process.env.REPORT_ADMIN_PASSCODE?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return pass && key ? createHmac("sha256", key).update(`gr-admin:${pass}`).digest("hex") : null;
}

export function adminConfigured(): boolean {
  return !!process.env.REPORT_ADMIN_PASSCODE?.trim();
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function isAdmin(): Promise<boolean> {
  const s = secret();
  if (!s) return false;
  const v = (await cookies()).get(COOKIE)?.value;
  return !!v && same(v, s);
}

export async function signInAdmin(passcode: string): Promise<boolean> {
  const pass = process.env.REPORT_ADMIN_PASSCODE?.trim();
  const s = secret();
  if (!pass || !s || !same(passcode.trim(), pass)) return false;
  (await cookies()).set(COOKIE, s, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: COOKIE_PATH, maxAge: 60 * 60 * 24 * 30 });
  return true;
}

export async function signOutAdmin(): Promise<void> {
  (await cookies()).set(COOKIE, "", { path: COOKIE_PATH, maxAge: 0 });
}
