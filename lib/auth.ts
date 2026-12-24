import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "zyphor_dashboard_session";
const SESSION_SECONDS = 60 * 60 * 12;

function signature(value: string) {
  const secret = process.env.DASHBOARD_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("DASHBOARD_SESSION_SECRET precisa ter pelo menos 32 caracteres.");
  return createHmac("sha256", secret).update(value).digest("hex");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function verifyPassword(input: string) {
  const expected = process.env.DASHBOARD_PASSWORD;
  if (!expected) throw new Error("DASHBOARD_PASSWORD não configurada.");
  return safeEqual(input, expected);
}

export function createSessionToken() {
  const issued = Math.floor(Date.now() / 1000).toString();
  return issued + "." + signature(issued);
}

export async function hasValidSession() {
  try {
    const token = (await cookies()).get(COOKIE_NAME)?.value;
    if (!token) return false;
    const [issued, received] = token.split(".");
    if (!issued || !received || !/^\d+$/.test(issued)) return false;
    const age = Math.floor(Date.now() / 1000) - Number(issued);
    return age >= 0 && age <= SESSION_SECONDS && safeEqual(signature(issued), received);
  } catch {
    return false;
  }
}

export const sessionCookie = {
  name: COOKIE_NAME,
  maxAge: SESSION_SECONDS
};