"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, Boxes, CircleHelp, Clock3, Command, ExternalLink, KeyRound, LayoutDashboard, LogOut, Menu, RefreshCw, Server, Settings2, ShieldCheck, Users, X } from "lucide-react";

type Mode = { id: string; name?: string; title?: string; description?: string; enabled?: boolean; createdAt?: string };
type RequestItem = { id: string; status: string; mode?: string; modeName?: string; playerName?: string; createdAt?: string; externalRoomId?: string };

const nav = [
  { label: "Visão geral", icon: LayoutDashboard, active: true },
  { label: "Modos", icon: Boxes },
  { label: "Solicitações", icon: Clock3 },
  { label: "Integrações", icon: Activity },
  { label: "Configurações", icon: Settings2 }
];

function StatCard({ label, value, hint, icon: Icon }: { label: string; value: string; hint: string; icon: typeof Activity }) {
  return <div className="surface rounded-2xl p-4 sm:p-5">
    <div className="flex items-center justify-between"><span className="text-sm text-slate-400">{label}</span><span className="rounded-xl border border-line bg-white/[.03] p-2 text-cyan"><Icon size={17}/></span></div>
    <div className="mt-4 text-3xl font-semibold tracking-tight">{value}</div>
    <div className="mt-2 text-xs text-slate-500">{hint}</div>
  </div>;
}

export default function Home() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [section, setSection] = useState("Visão geral");
  const [modes, setModes] = useState<Mode[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [apiError, setApiError] = useState("");
  const [lastUpdate, setLastUpdate] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setApiError("");
    try {
      const [modeResponse, requestResponse] = await Promise.all([
        fetch("/api/backend/v1/modes?limit=100", { cache: "no-store" }),
        fetch("/api/backend/v1/room-requests?limit=100", { cache: "no-store" })
      ]);
      if (modeResponse.status === 401 || requestResponse.status === 401) { setAuthenticated(false); return; }
      const modeData = await modeResponse.json();
      const requestData = await requestResponse.json();
      if (!modeResponse.ok) throw new Error(modeData.error || "Falha ao carregar modos.");
      if (!requestResponse.ok) throw new Error(requestData.error || "Falha ao carregar solicitações.");
      setModes(Array.isArray(modeData) ? modeData : modeData.items || modeData.data || []);
      setRequests(Array.isArray(requestData) ? requestData : requestData.items || requestData.data || []);
      setLastUpdate(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Erro ao carregar dados.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetch("/api/session").then((r) => r.json()).then((d) => {
      setAuthenticated(Boolean(d.authenticated));
      if (d.authenticated) void loadData();
    }).catch(() => setAuthenticated(false));
  }, [loadData]);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setLoginError("");
    const response = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    const data = await response.json();
    if (!response.ok) { setLoginError(data.error || "Não foi possível entrar."); return; }
    setAuthenticated(true); setPassword(""); void loadData();
  }

  async function logout() {
    await fetch("/api/session", { method: "DELETE" });
    setAuthenticated(false); setModes([]); setRequests([]);
  }

  if (authenticated === null) return <main className="grid min-h-screen place-items-center text-sm text-slate-500">Carregando ZYPhor Salas…</main>;

  if (!authenticated) return <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
    <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-cyan/10 blur-[110px]"/>
    <div className="surface relative w-full max-w-md rounded-3xl p-7 shadow-glow sm:p-9">
      <div className="mb-8 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-cyan text-ink"><Command size={23}/></div><div><div className="font-semibold tracking-wide">ZYPhor <span className="text-cyan">SALAS</span></div><div className="text-xs text-slate-500">PAINEL ADMINISTRATIVO</div></div></div>
      <h1 className="text-2xl font-semibold">Acesso ao Dashboard</h1><p className="mt-2 text-sm leading-6 text-slate-400">Entre com a senha administrativa para gerenciar sua API.</p>
      <form onSubmit={login} className="mt-7 space-y-4">
        <label className="block text-xs font-medium text-slate-400">SENHA DE ACESSO</label>
        <div className="flex items-center gap-3 rounded-xl border border-line bg-black/20 px-4"><KeyRound size={17} className="text-slate-500"/><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Sua senha administrativa" className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-slate-600"/></div>
        {loginError && <p className="text-sm text-red-400">{loginError}</p>}
        <button className="h-12 w-full rounded-xl bg-cyan font-semibold text-ink transition hover:brightness-110">Entrar no painel</button>
      </form>
      <div className="mt-7 flex items-center gap-2 border-t border-line pt-5 text-xs text-slate-500"><ShieldCheck size={15} className="text-cyan"/> Sessão protegida por cookie HttpOnly.</div>
    </div>
  </main>;

  const queued = requests.filter((r) => r.status === "queued").length;
  const processing = requests.filter((r) => r.status === "processing").length;
  const completed = requests.filter((r) => r.status === "completed").length;

  return <main className="min-h-screen">
    <div className="mx-auto flex min-h-screen max-w-[1600px]">
      {mobileNav && <button aria-label="Fechar menu" onClick={() => setMobileNav(false)} className="fixed inset-0 z-30 bg-black/70 lg:hidden"/>}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-[#0d1116] p-5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan text-ink"><Command size={21}/></div><div className="font-semibold tracking-wide">ZYPhor <span className="text-cyan">Salas</span><div className="text-[10px] font-normal tracking-[.2em] text-slate-500">DASHBOARD</div></div></div><button onClick={() => setMobileNav(false)} className="text-slate-500 lg:hidden"><X size={19}/></button></div>
        <div className="mt-10 text-[10px] font-semibold tracking-[.2em] text-slate-600">GERENCIAMENTO</div>
        <nav className="mt-3 space-y-1">{nav.map((item) => <button key={item.label} onClick={() => { setSection(item.label); setMobileNav(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${section === item.label ? "bg-cyan/10 text-cyan" : "text-slate-400 hover:bg-white/[.04] hover:text-white"}`}><item.icon size={17}/>{item.label}{section === item.label && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan"/>}</button>)}</nav>
        <div className="mt-auto rounded-2xl border border-line bg-white/[.025] p-4"><div className="flex items-center gap-2 text-xs font-medium"><span className="h-2 w-2 rounded-full bg-emerald-400"/>{apiError ? "API sem conexão" : "Painel protegido"}</div><p className="mt-2 text-xs leading-5 text-slate-500">A comunicação com a API acontece pelo servidor.</p></div>
        <button onClick={logout} className="mt-4 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-white/[.04] hover:text-white"><LogOut size={17}/> Sair do painel</button>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-line bg-ink/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3"><button onClick={() => setMobileNav(true)} className="text-slate-400 lg:hidden"><Menu size={21}/></button><div><div className="text-sm font-semibold">{section}</div><div className="mt-1 text-xs text-slate-500">ZYPhor Salas / {section}</div></div></div>
          <div className="flex items-center gap-2 sm:gap-4"><span className="hidden text-xs text-slate-500 sm:block">{lastUpdate ? "Atualizado às " + lastUpdate : "Aguardando dados"}</span><button onClick={() => void loadData()} disabled={loading} className="flex h-9 items-center gap-2 rounded-lg border border-line px-3 text-xs text-slate-300 hover:bg-white/[.04] disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/><span className="hidden sm:inline">Atualizar</span></button><div className="grid h-9 w-9 place-items-center rounded-full border border-cyan/30 bg-cyan/10 text-cyan"><ShieldCheck size={17}/></div></div>
        </header>

        <div className="mx-auto max-w-7xl p-4 sm:p-7">
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><div className="text-xs font-semibold tracking-[.18em] text-cyan">CENTRAL DE CONTROLE</div><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Visão geral</h1><p className="mt-2 text-sm text-slate-500">Acompanhe os modos e as solicitações gerenciadas pela API.</p></div><div className="flex items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-400"/>{apiError ? "Verifique a conexão" : "Atualização manual disponível"}</div></div>

          {apiError && <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/[.06] p-4 text-sm text-amber-200">{apiError}<p className="mt-1 text-xs text-amber-200/60">Confira ZYPHOR_API_URL e ZYPHOR_API_KEY nas variáveis da hospedagem.</p></div>}

          {section === "Visão geral" || section === "Solicitações" ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Modos cadastrados" value={String(modes.length)} hint="Registros recebidos da API" icon={Boxes}/>
            <StatCard label="Solicitações" value={String(requests.length)} hint="Total carregado" icon={Users}/>
            <StatCard label="Na fila" value={String(queued)} hint="Aguardando processamento" icon={Clock3}/>
            <StatCard label="Concluídas" value={String(completed)} hint={processing + " em processamento"} icon={ShieldCheck}/>
          </div> : null}

          {section === "Visão geral" || section === "Solicitações" ? <div className="surface mt-6 overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4"><div><h2 className="font-semibold">Solicitações recentes</h2><p className="mt-1 text-xs text-slate-500">Dados atuais da API ZYPhor</p></div><span className="rounded-lg border border-line px-2.5 py-1 text-xs text-slate-400">{requests.length} registros</span></div>
            {requests.length ? <div className="overflow-x-auto"><table className="w-full min-w-[580px] text-left text-sm"><thead className="bg-white/[.02] text-xs text-slate-500"><tr><th className="px-5 py-3 font-medium">ID</th><th className="px-5 py-3 font-medium">Modo</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Sala externa</th></tr></thead><tbody>{requests.slice(0, 8).map((item) => <tr key={item.id} className="border-t border-line/70"><td className="px-5 py-4 font-mono text-xs text-slate-400">{item.id.slice(0, 12)}</td><td className="px-5 py-4">{item.modeName || item.mode || "—"}</td><td className="px-5 py-4"><span className="rounded-full border border-line px-2.5 py-1 text-xs text-slate-300">{item.status}</span></td><td className="px-5 py-4 text-xs text-slate-500">{item.externalRoomId || "—"}</td></tr>)}</tbody></table></div> : <div className="grid min-h-44 place-items-center px-5 text-center"><div><div className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-white/[.04] text-slate-500"><Clock3 size={19}/></div><p className="mt-3 text-sm text-slate-300">Nenhuma solicitação encontrada</p><p className="mt-1 text-xs text-slate-600">Quando a API receber solicitações, elas aparecerão aqui.</p></div></div>}
          </div> : null}

          {section === "Modos" && <div className="surface mt-6 overflow-hidden rounded-2xl"><div className="border-b border-line px-5 py-4"><h2 className="font-semibold">Modos cadastrados</h2><p className="mt-1 text-xs text-slate-500">Lista sincronizada com a API.</p></div>{modes.length ? <div className="divide-y divide-line/70">{modes.map((mode) => <div key={mode.id} className="flex items-center justify-between gap-3 px-5 py-4"><div><div className="text-sm font-medium">{mode.name || mode.title || "Modo sem nome"}</div><div className="mt-1 text-xs text-slate-500">{mode.description || "Sem descrição"}</div></div><span className="rounded-full border border-line px-2.5 py-1 text-xs text-slate-400">{mode.enabled === false ? "Desativado" : "Ativo"}</span></div>)}</div> : <p className="p-8 text-center text-sm text-slate-500">Nenhum modo cadastrado.</p>}</div>}

          {["Integrações", "Configurações"].includes(section) && <div className="surface mt-6 rounded-2xl p-6"><div className="grid h-11 w-11 place-items-center rounded-xl bg-cyan/10 text-cyan"><Settings2 size={21}/></div><h2 className="mt-4 text-lg font-semibold">{section}</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">Esta área será conectada às configurações reais da API nas próximas etapas. Nenhuma alteração fictícia será exibida como salva.</p><div className="mt-5 flex items-center gap-2 text-xs text-slate-500"><CircleHelp size={15}/> Estrutura inicial em desenvolvimento.</div></div>}

          <footer className="mt-8 flex flex-col gap-2 border-t border-line pt-5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between"><span>ZYPhor Salas • Dashboard v1.0.0</span><span className="flex items-center gap-1.5"><ShieldCheck size={13}/> API key protegida no servidor</span></footer>
        </div>
      </section>
    </div>
  </main>;
}