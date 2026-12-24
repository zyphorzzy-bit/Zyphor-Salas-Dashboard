import { NextResponse } from "next/server";
import { createSessionToken, sessionCookie, verifyPassword } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const password = typeof body?.password === "string" ? body.password : "";
    if (!password || password.length > 256 || !verifyPassword(password)) {
      return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
    }
    const response = NextResponse.json({ authenticated: true });
    response.cookies.set(sessionCookie.name, createSessionToken(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: sessionCookie.maxAge
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Configure as variáveis de acesso do Dashboard." }, { status: 503 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(sessionCookie.name, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}

export async function GET() {
  const { hasValidSession } = await import("@/lib/auth");
  return NextResponse.json({ authenticated: await hasValidSession() });
}