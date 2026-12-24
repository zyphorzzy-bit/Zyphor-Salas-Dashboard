import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ path: string[] }> };

async function proxy(request: Request, context: Context) {
  // Dashboard sem login: somente leitura, para não expor operações administrativas.
  if (request.method !== "GET") return NextResponse.json({ error: "Este painel está em modo somente leitura." }, { status: 405 });

  const base = process.env.ZYPHOR_API_URL?.replace(/\\/+$/, "");
  const key = process.env.ZYPHOR_API_KEY;
  if (!base || !key) return NextResponse.json({ error: "API não configurada no servidor." }, { status: 503 });

  const { path } = await context.params;
  if (path.length !== 2 || path[0] !== "v1" || !["modes", "room-requests"].includes(path[1])) {
    return NextResponse.json({ error: "Rota não permitida." }, { status: 404 });
  }
  const safePath = path.map((part) => encodeURIComponent(part)).join("/");
  const incoming = new URL(request.url);
  const target = base + "/" + safePath + incoming.search;
  try {
    const upstream = await fetch(target, {
      method: "GET",
      headers: { Authorization: "Bearer " + key, Accept: "application/json" },
      cache: "no-store"
    });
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
