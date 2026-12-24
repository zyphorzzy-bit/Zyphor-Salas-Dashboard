import { NextResponse } from "next/server";
import { hasValidSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ path: string[] }> };

async function proxy(request: Request, context: Context) {
  if (!(await hasValidSession())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });

  const base = process.env.ZYPHOR_API_URL?.replace(/\/+$/, "");
  const key = process.env.ZYPHOR_API_KEY;
  if (!base || !key) return NextResponse.json({ error: "API não configurada no servidor." }, { status: 503 });

  const { path } = await context.params;
  const safePath = path.map((part) => encodeURIComponent(part)).join("/");
  const incoming = new URL(request.url);
  const target = base + "/" + safePath + incoming.search;
  const headers = new Headers({ Authorization: "Bearer " + key, Accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);

  try {
    const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.text();
    const upstream = await fetch(target, { method: request.method, headers, body, cache: "no-store" });
    const data = await upstream.text();
    return new NextResponse(data, {
      status: upstream.status,
      headers: { "Content-Type": upstream.headers.get("content-type") || "application/json", "Cache-Control": "no-store" }
    });
  } catch {
    return NextResponse.json({ error: "Não foi possível conectar à API ZYPhor." }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;