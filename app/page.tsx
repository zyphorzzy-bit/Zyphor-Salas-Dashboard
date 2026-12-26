"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Boxes, CircleHelp, Clock3, Command, Gamepad2, LayoutDashboard, Menu, RefreshCw, Settings2, ShieldCheck, Users, X } from "lucide-react";

const API_URL = (process.env.NEXT_PUBLIC_ZYPHOR_API_URL || "").replace(/\/+$/, "");

type Mode = { id: string; name?: string; title?: string; description?: string; enabled?: boolean; createdAt?: string };
type RequestItem = { id: string; status: string; mode?: string; modeName?: string; playerName?: string; createdAt?: string; externalRoomId?: string };
type Room = { id: string; modeId: string; modeName?: string; serverName: string; status: "waiting" | "running" | "finished" | "cancelled"; participantCount: number; capacity: number; createdAt: string; updatedAt: string };
type Rotation = { enabled: boolean; intervalMinutes: number; currentMode?: { id: string; name: string } | null; nextMode?: { id: string; name: string } | null; nextRotationAt?: string | null; modeIds: string[] };

const nav = [
  { label: "Visão geral", icon: LayoutDashboard, active: true },
  { label: "Modos", icon: Boxes },
  { label: "Rotação", icon: RefreshCw },
  { label: "Solicitações", icon: Clock3 },
  { label: "Monitor ao vivo", icon: Gamepad2 },
  { label: "Integrações", icon: Activity },
  { label: "Configurações", icon: Settings2 },
  { label: "Proprietário", icon: ShieldCheck }
];

function StatCard({ label, value, hint, icon: Icon }: { label: string; value: string; hint: string; icon: typeof Activity }) {
  return <div className="surface rounded-2xl p-4 sm:p-5">
    <div className="flex items-center justify-between"><span className="text-sm text-slate-400">{label}</span><span className="rounded-xl border border-line bg-white/[.03] p-2 text-violet"><Icon size={17}/></span></div>
    <div className="mt-4 text-3xl font-semibold tracking-tight">{value}</div>
    <div className="mt-2 text-xs text-slate-500">{hint}</div>
  </div>;
}

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [section, setSection] = useState("Visão geral");
  const [modes, setModes] = useState<Mode[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [rotation, setRotation] = useState<Rotation>({ enabled: false, intervalMinutes: 30, modeIds: [] });
  const [apiError, setApiError] = useState("");
  const [lastUpdate, setLastUpdate] = useState("");
  const [apiUrl, setApiUrl] = useState(API_URL);
  const [apiUrlDraft, setApiUrlDraft] = useState(API_URL);
  const [apiMessage, setApiMessage] = useState("");

  useEffect(() => { const saved = window.localStorage.getItem("zyphor_api_url"); if (saved) { setApiUrl(saved.replace(/\/+$/, "")); setApiUrlDraft(saved); } }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setApiError("");
    try {
      if (!apiUrl) throw new Error("Informe a URL pública da API na seção Integrações.");
      const response = await fetch(apiUrl + "/public/dashboard", { cache: "no-store" });
      const contentType = response.headers.get("content-type") || "";
      const raw = await response.text();
      let data: any;
      try { data = JSON.parse(raw); }
      catch {
        const looksLikeHtml = /<!doctype html|<html[\\s>]/i.test(raw);
        throw new Error(looksLikeHtml
          ? "A URL configurada não está apontando para a API ZYPhor (recebi uma página HTML). Informe o domínio público do serviço Zyphor-Salas-Api, não o endereço do Dashboard/GitHub."
          : "A API respondeu em formato inválido. Confira se o serviço Zyphor-Salas-Api está iniciado.");
      }
      if (!contentType.includes("application/json")) throw new Error("A URL respondeu com " + (contentType || "tipo de conteúdo desconhecido") + ", não JSON. Confira o domínio da API.");
      if (!response.ok) throw new Error(data.message || "Falha ao carregar dados (HTTP " + response.status + ").");
      setModes(Array.isArray(data.modes) ? data.modes : []);
      setRequests(Array.isArray(data.roomRequests) ? data.roomRequests : []);
      setRooms(Array.isArray(data.rooms) ? data.rooms : []);
      setRotation(data.rotation || { enabled: false, intervalMinutes: 30, modeIds: [] });
      setLastUpdate(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Erro ao carregar dados.");
    } finally { setLoading(false); }
  }, [apiUrl]);

  useEffect(() => { void loadData(); }, [loadData]);
  useEffect(() => { const timer = window.setInterval(() => { void loadData(); }, 30000); return () => window.clearInterval(timer); }, [loadData]);

  const saveApiUrl = () => { const clean = apiUrlDraft.trim().replace(/\/+$/, ""); if (!/^https?:\/\//i.test(clean)) { setApiMessage("Informe uma URL completa começando com https://."); return; } window.localStorage.setItem("zyphor_api_url", clean); setApiUrl(clean); setApiMessage("URL salva neste navegador. Testando conexão..."); };

  const queued = requests.filter((r) => r.status === "queued").length;
  const processing = requests.filter((r) => r.status === "processing").length;
  const completed = requests.filter((r) => r.status === "completed").length;
  const activeRooms = rooms.filter((room) => room.status === "waiting" || room.status === "running").length;

  return <main className="min-h-screen">
    <div className="mx-auto flex min-h-screen max-w-[1600px]">
      {mobileNav && <button aria-label="Fechar menu" onClick={() => setMobileNav(false)} className="fixed inset-0 z-30 bg-black/70 lg:hidden"/>}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-[#0d1116] p-5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-violet text-ink"><Command size={21}/></div><div className="font-semibold tracking-wide">ZYPhor <span className="text-violet">Salas</span><div className="text-[10px] font-normal tracking-[.2em] text-slate-500">DASHBOARD</div></div></div><button onClick={() => setMobileNav(false)} className="text-slate-500 lg:hidden"><X size={19}/></button></div>
        <div className="mt-10 text-[10px] font-semibold tracking-[.2em] text-slate-600">GERENCIAMENTO</div>
        <nav className="mt-3 space-y-1">{nav.map((item) => <button key={item.label} onClick={() => { if (item.label === "Proprietário") { window.location.href = "./owner"; return; } setSection(item.label); setMobileNav(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${section === item.label ? "bg-violet/10 text-violet" : "text-slate-400 hover:bg-white/[.04] hover:text-white"}`}><item.icon size={17}/>{item.label}{section === item.label && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet"/>}</button>)}</nav>
        <div className="mt-auto rounded-2xl border border-line bg-white/[.025] p-4"><div className="flex items-center gap-2 text-xs font-medium"><span className="h-2 w-2 rounded-full bg-emerald-400"/>{apiError ? "API sem conexão" : "Painel conectado"}</div><p className="mt-2 text-xs leading-5 text-slate-500">A leitura dos dados acontece pela rota pública e limitada da API.</p></div>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-line bg-ink/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3"><button onClick={() => setMobileNav(true)} className="text-slate-400 lg:hidden"><Menu size={21}/></button><div><div className="text-sm font-semibold">{section}</div><div className="mt-1 text-xs text-slate-500">ZYPhor Salas / {section}</div></div></div>
          <div className="flex items-center gap-2 sm:gap-4"><span className="hidden text-xs text-slate-500 sm:block">{lastUpdate ? "Atualizado às " + lastUpdate : "Aguardando dados"}</span><button onClick={() => void loadData()} disabled={loading} className="flex h-9 items-center gap-2 rounded-lg border border-line px-3 text-xs text-slate-300 hover:bg-white/[.04] disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/><span className="hidden sm:inline">Atualizar</span></button><div className="grid h-9 w-9 place-items-center rounded-full border border-violet/30 bg-violet/10 text-violet"><ShieldCheck size={17}/></div></div>
        </header>

        <div className="mx-auto max-w-7xl p-4 sm:p-7">
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><div className="text-xs font-semibold tracking-[.18em] text-violet">CENTRAL DE CONTROLE</div><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Visão geral</h1><p className="mt-2 text-sm text-slate-500">Acompanhe os modos e as solicitações gerenciadas pela API.</p></div><div className="flex items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-400"/>{apiError ? "Verifique a conexão" : "Atualização manual disponível"}</div></div>

          {apiError && <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/[.06] p-4 text-sm text-amber-200">{apiError}<p className="mt-1 text-xs text-amber-200/60">Confira NEXT_PUBLIC_ZYPHOR_API_URL na configuração de build do Dashboard e API_KEY somente na hospedagem da API.</p></div>}

          {section === "Visão geral" || section === "Solicitações" ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Modos cadastrados" value={String(modes.length)} hint="Registros recebidos da API" icon={Boxes}/>
            <StatCard label="Solicitações" value={String(requests.length)} hint="Total carregado" icon={Users}/>
            <StatCard label="Na fila" value={String(queued)} hint="Aguardando processamento" icon={Clock3}/>
            <StatCard label="Concluídas" value={String(completed)} hint={processing + " em processamento"} icon={ShieldCheck}/>
            <StatCard label="Salas monitoradas" value={String(activeRooms)} hint={rooms.length + " registros no total"} icon={Gamepad2}/>
          </div> : null}

          {section === "Visão geral" || section === "Solicitações" ? <div className="surface mt-6 overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4"><div><h2 className="font-semibold">Solicitações recentes</h2><p className="mt-1 text-xs text-slate-500">Dados atuais da API ZYPhor</p></div><span className="rounded-lg border border-line px-2.5 py-1 text-xs text-slate-400">{requests.length} registros</span></div>
            {requests.length ? <div className="overflow-x-auto"><table className="w-full min-w-[580px] text-left text-sm"><thead className="bg-white/[.02] text-xs text-slate-500"><tr><th className="px-5 py-3 font-medium">ID</th><th className="px-5 py-3 font-medium">Modo</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Sala externa</th></tr></thead><tbody>{requests.slice(0, 8).map((item) => <tr key={item.id} className="border-t border-line/70"><td className="px-5 py-4 font-mono text-xs text-slate-400">{item.id.slice(0, 12)}</td><td className="px-5 py-4">{item.modeName || item.mode || "—"}</td><td className="px-5 py-4"><span className="rounded-full border border-line px-2.5 py-1 text-xs text-slate-300">{item.status}</span></td><td className="px-5 py-4 text-xs text-slate-500">{item.externalRoomId || "—"}</td></tr>)}</tbody></table></div> : <div className="grid min-h-44 place-items-center px-5 text-center"><div><div className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-white/[.04] text-slate-500"><Clock3 size={19}/></div><p className="mt-3 text-sm text-slate-300">Nenhuma solicitação encontrada</p><p className="mt-1 text-xs text-slate-600">Quando a API receber solicitações, elas aparecerão aqui.</p></div></div>}
          </div> : null}


          {section === "Monitor ao vivo" && <div className="mt-6 space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end"><div><h2 className="text-lg font-semibold">Monitor de salas</h2><p className="mt-1 text-xs text-slate-500">Acompanhamento dos registros recebidos pela API. Dados do jogo só aparecem quando uma integração autorizada os enviar.</p></div><span className="rounded-full border border-line px-3 py-1.5 text-xs text-slate-400">{activeRooms} salas ativas</span></div>
            {rooms.length ? <div className="grid gap-3 xl:grid-cols-2">{rooms.map((room) => <article key={room.id} className="surface rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3"><div><div className="text-xs tracking-wide text-violet">{room.modeName || room.modeId}</div><h3 className="mt-1 text-base font-semibold">{room.serverName}</h3><div className="mt-1 font-mono text-[11px] text-slate-600">{room.id}</div></div><span className={`rounded-full border px-2.5 py-1 text-[11px] ${room.status === "running" ? "border-emerald-500/30 text-emerald-300" : room.status === "waiting" ? "border-violet/30 text-violet" : "border-line text-slate-400"}`}>{room.status === "running" ? "Em andamento" : room.status === "waiting" ? "Aguardando" : room.status === "finished" ? "Finalizada" : "Cancelada"}</span></div>
              <div className="mt-5 flex items-end justify-between"><div><div className="text-xs text-slate-500">Participantes</div><div className="mt-1 text-2xl font-semibold tabular-nums">{room.participantCount}<span className="text-sm text-slate-500">/{room.capacity}</span></div></div><div className="text-right text-xs text-slate-500">Atualizada<br/>{new Date(room.updatedAt).toLocaleString("pt-BR")}</div></div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-violet" style={{ width: `${Math.min(100, room.participantCount / Math.max(1, room.capacity) * 100)}%` }}/></div>
              <div className="mt-3 text-[11px] text-slate-600">ID e senha da sala não são exibidos nesta visão pública.</div>
            </article>)}</div> : <div className="surface grid min-h-48 place-items-center rounded-2xl p-6 text-center"><div><Gamepad2 className="mx-auto text-slate-600" size={25}/><p className="mt-3 text-sm text-slate-300">Nenhuma sala registrada</p><p className="mt-1 text-xs text-slate-600">Quando o bot ou uma integração autorizada registrar salas, elas aparecerão aqui.</p></div></div>}
          </div>}
          {section === "Rotação" && <div className="mt-6 space-y-4"><div className="surface rounded-2xl p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-xs font-semibold tracking-[.18em] text-violet">ROTAÇÃO CENTRAL</div><h2 className="mt-2 text-xl font-semibold">{rotation.enabled ? "Rotação automática ativa" : "Rotação pausada"}</h2><p className="mt-2 text-sm text-slate-400">A API controla uma única sequência compartilhada pelos clientes conectados.</p></div><span className={`rounded-full border px-3 py-1.5 text-xs ${rotation.enabled ? "border-emerald-500/30 text-emerald-300" : "border-line text-slate-400"}`}>{rotation.enabled ? "Ativa" : "Pausada"}</span></div><div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-line bg-black/20 p-4"><div className="text-xs text-slate-500">Modo atual</div><div className="mt-2 font-semibold">{rotation.currentMode?.name || "Não definido"}</div></div><div className="rounded-xl border border-line bg-black/20 p-4"><div className="text-xs text-slate-500">Próximo modo</div><div className="mt-2 font-semibold">{rotation.nextMode?.name || "—"}</div></div><div className="rounded-xl border border-line bg-black/20 p-4"><div className="text-xs text-slate-500">Intervalo</div><div className="mt-2 font-semibold">{rotation.intervalMinutes} minuto(s)</div></div></div><div className="mt-4 text-xs text-slate-500">{rotation.nextRotationAt ? "Próxima troca prevista: " + new Date(rotation.nextRotationAt).toLocaleString("pt-BR") : "Nenhuma troca agendada."}</div><div className="mt-5 rounded-xl border border-violet/20 bg-violet/[.04] p-4 text-xs leading-5 text-slate-400">Para editar os modos, a ordem, o intervalo ou ativar/pausar a rotação, abra o <a href="./owner" className="font-semibold text-violet underline">Owner Panel → Rotação</a>. Discord e Telegram devem consultar esta mesma API para acompanhar a sequência.</div></div></div>}

          {section === "Modos" && <div className="surface mt-6 overflow-hidden rounded-2xl"><div className="border-b border-line px-5 py-4"><h2 className="font-semibold">Modos cadastrados</h2><p className="mt-1 text-xs text-slate-500">Lista sincronizada com a API.</p></div>{modes.length ? <div className="divide-y divide-line/70">{modes.map((mode) => <div key={mode.id} className="flex items-center justify-between gap-3 px-5 py-4"><div><div className="text-sm font-medium">{mode.name || mode.title || "Modo sem nome"}</div><div className="mt-1 text-xs text-slate-500">{mode.description || "Sem descrição"}</div></div><span className="rounded-full border border-line px-2.5 py-1 text-xs text-slate-400">{mode.enabled === false ? "Desativado" : "Ativo"}</span></div>)}</div> : <p className="p-8 text-center text-sm text-slate-500">Nenhum modo cadastrado.</p>}</div>}

          {section === "Integrações" && <div className="mt-6 space-y-4"><div className="surface rounded-2xl p-6"><div className="grid h-11 w-11 place-items-center rounded-xl bg-violet/10 text-violet"><Activity size={21}/></div><h2 className="mt-4 text-lg font-semibold">Conectar API ZYPhor</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Cole aqui a URL pública da hospedagem onde a ZYPhor Salas API está instalada. Não coloque chave, token ou senha neste campo.</p><label className="mt-5 block text-xs font-medium text-slate-400">URL base da API</label><div className="mt-2 flex flex-col gap-2 sm:flex-row"><input value={apiUrlDraft} onChange={(e) => setApiUrlDraft(e.target.value)} placeholder="https://sua-api.exemplo.com" className="min-w-0 flex-1 rounded-xl border border-line bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-violet"/><button onClick={saveApiUrl} className="rounded-xl bg-violet px-5 py-3 text-sm font-semibold text-ink hover:brightness-110">Salvar e testar</button></div>{apiMessage && <p className="mt-3 text-xs text-violet">{apiMessage}</p>}<p className="mt-3 break-all text-xs text-slate-500">URL usada para leitura: {apiUrl ? apiUrl + "/public/dashboard" : "Ainda não configurada"}</p></div><div className="surface rounded-2xl p-6"><h3 className="font-semibold">Onde encontrar essa URL?</h3><ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-slate-400"><li>Abra o painel da hospedagem onde você publicou o repositório <strong className="text-slate-200">Zyphor-Salas-Api</strong>.</li><li>Entre no serviço da API e procure por <strong className="text-slate-200">Domains</strong>, <strong className="text-slate-200">Domínios</strong> ou <strong className="text-slate-200">Public URL</strong>.</li><li>Copie o domínio HTTPS gerado pela hospedagem. Use somente a URL base, sem adicionar <code className="text-violet">/public/dashboard</code>.</li><li>Cole no campo acima e clique em <strong className="text-slate-200">Salvar e testar</strong>. A URL fica salva apenas neste navegador.</li></ol><div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/[.06] p-4 text-xs leading-5 text-amber-200">Na hospedagem da API, configure CORS_ORIGIN como https://zyphorzzy-bit.github.io. No GitHub, em Settings → Secrets and variables → Actions → Variables, configure ZYPHOR_API com o domínio HTTPS da API. A API Key de integração será gerada no Owner Panel e deve ficar somente nas configurações privadas dos bots/serviços — nunca no navegador.</div><div className="mt-4 text-xs text-slate-500">Se a API ainda não estiver hospedada, primeiro publique o repositório Zyphor-Salas-Api e gere um domínio público HTTPS.</div></div><div className="surface rounded-2xl p-6"><h3 className="font-semibold">Rotas utilizadas</h3><p className="mt-2 text-xs text-slate-500">O Dashboard consulta somente esta rota pública no momento:</p><code className="mt-3 block break-all rounded-lg bg-black/30 p-3 text-xs text-violet">GET /public/dashboard</code></div></div>}
          {section === "Configurações" && <div className="surface mt-6 rounded-2xl p-6"><div className="grid h-11 w-11 place-items-center rounded-xl bg-violet/10 text-violet"><Settings2 size={21}/></div><h2 className="mt-4 text-lg font-semibold">Configurações</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">As configurações administrativas serão habilitadas quando os controles seguros da API estiverem implementados.</p><div className="mt-5 flex items-center gap-2 text-xs text-slate-500"><CircleHelp size={15}/> Nenhuma alteração fictícia será exibida como salva.</div></div>}

          <footer className="mt-8 flex flex-col gap-2 border-t border-line pt-5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between"><span>ZYPhor Salas • Dashboard v1.0.0</span><span className="flex items-center gap-1.5"><ShieldCheck size={13}/> API key protegida no servidor</span></footer>
        </div>
      </section>
    </div>
  </main>;
}