"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowLeft, Boxes, Check, Clock3, KeyRound, Play, Plus, RefreshCw, Save, ShieldCheck, Trash2, XCircle } from "lucide-react";

type Mode = { id: string; name: string; description?: string; settings?: Record<string, unknown>; createdAt?: string };
type Room = { id: string; modeId: string; serverName: string; creatorId: string; roomCode: string; password: string; capacity: number; status: string; participants?: { userId: string; name: string }[]; createdAt: string; updatedAt: string };
type RoomRequest = { id: string; modeId: string; playerName: string; status: string; externalRoomId?: string | null; message?: string; createdAt: string };
type Rotation = { enabled: boolean; intervalMinutes: number; modeIds: string[]; currentMode?: { name: string } | null; nextMode?: { name: string } | null; nextRotationAt?: string | null };
type Tab = "overview" | "modes" | "rooms" | "requests" | "rotation" | "keys";

const button = "rounded-xl border border-white/10 px-3 py-2 text-sm transition hover:border-violet-400/50 hover:text-violet-200 disabled:opacity-40";
const field = "w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-violet-400";

export default function OwnerPage() {
  const [apiUrl, setApiUrl] = useState("");
  const [key, setKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [newOwnerKey, setNewOwnerKey] = useState("");
  const [newAccessKey, setNewAccessKey] = useState("");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [modes, setModes] = useState<Mode[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [requests, setRequests] = useState<RoomRequest[]>([]);
  const [rotation, setRotation] = useState<Rotation>({ enabled: false, intervalMinutes: 30, modeIds: [] });
  const [accessStatus, setAccessStatus] = useState<any>(null);
  const [integrationStatus, setIntegrationStatus] = useState<any>(null);
  const [newIntegrationKey, setNewIntegrationKey] = useState("");
  const [modeId, setModeId] = useState("");
  const [modeName, setModeName] = useState("");
  const [description, setDescription] = useState("");
  const [settings, setSettings] = useState("{}");
  const [editingMode, setEditingMode] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setApiUrl(localStorage.getItem("zyphor_api_url") || "");
    const saved = sessionStorage.getItem("zyphor_owner_key") || "";
    setKey(saved);
    setKeyInput(saved);
  }, []);

  const request = useCallback(async (path: string, method = "GET", body?: unknown, token = key) => {
    if (!apiUrl) throw new Error("Configure primeiro a URL base da API na tela principal, em Integrações.");
    const response = await fetch(apiUrl.replace(/\/+$/, "") + path, {
      method,
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: "Bearer " + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store"
    });
    const raw = await response.text();
    let data: any = {};
    try { data = raw ? JSON.parse(raw) : {}; }
    catch { throw new Error("A API não retornou JSON. Confira se o domínio configurado é o da ZYPhor Salas API."); }
    if (!response.ok) throw new Error(data.message || "A API respondeu HTTP " + response.status + ".");
    return data;
  }, [apiUrl, key]);

  const refresh = useCallback(async (token = key) => {
    if (!token) return;
    setLoading(true);
    try {
      const [m, r, q, rot, k, ik] = await Promise.all([
        request("/v1/modes?limit=100", "GET", undefined, token),
        request("/v1/rooms?limit=100", "GET", undefined, token),
        request("/v1/room-requests?limit=100", "GET", undefined, token),
        request("/v1/rotation", "GET", undefined, token),
        request("/v1/keys/status", "GET", undefined, token),
        request("/v1/integration-key/status", "GET", undefined, token)
      ]);
      setModes(Array.isArray(m.modes) ? m.modes : []);
      setRooms(Array.isArray(r.rooms) ? r.rooms : []);
      setRequests(Array.isArray(q.roomRequests) ? q.roomRequests : []);
      setRotation(rot.rotation || { enabled: false, intervalMinutes: 30, modeIds: [] });
      setAccessStatus(k.key || null);
      setIntegrationStatus(ik.integrationKey || null);
      setMessage("Dados sincronizados com a API ZYPhor.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao carregar dados."); }
    finally { setLoading(false); }
  }, [key, request]);

  useEffect(() => { if (apiUrl && key) void refresh(key); }, [apiUrl, key, refresh]);

  async function connect() {
    try {
      const token = keyInput.trim();
      await request("/v1/modes?limit=1", "GET", undefined, token);
      setKey(token); sessionStorage.setItem("zyphor_owner_key", token);
      setMessage("Chave de proprietário validada.");
      await refresh(token);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível validar a chave."); }
  }

  async function generateOwnerKey() {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (key) headers.Authorization = "Bearer " + key;
      else headers["X-Owner-Setup-Secret"] = setupSecret.trim();
      const response = await fetch(apiUrl.replace(/\/+$/, "") + "/public/owner-key/generate", { method: "POST", headers, body: "{}", cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Falha ao gerar a chave.");
      setNewOwnerKey(data.key); setKey(data.key); setKeyInput(data.key);
      sessionStorage.setItem("zyphor_owner_key", data.key); setSetupSecret("");
      setMessage("Nova chave de proprietário criada. A anterior foi invalidada; copie a chave agora.");
      await refresh(data.key);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao gerar chave."); }
  }

  async function saveMode() {
    try {
      const parsed = JSON.parse(settings);
      const body = { name: modeName.trim(), description: description.trim(), settings: parsed };
      if (!body.name) throw new Error("Informe o nome do modo.");
      if (editingMode) await request("/v1/modes/" + encodeURIComponent(editingMode), "PATCH", body);
      else await request("/v1/modes", "POST", { ...body, id: modeId.trim().toLowerCase() });
      setModeId(""); setModeName(""); setDescription(""); setSettings("{}"); setEditingMode("");
      await refresh(); setMessage("Modo salvo.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Erro ao salvar modo."); }
  }

  async function deleteMode(id: string) {
    if (!confirm("Excluir o modo " + id + "?")) return;
    try { await request("/v1/modes/" + encodeURIComponent(id), "DELETE"); await refresh(); setMessage("Modo excluído."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível excluir."); }
  }

  async function roomAction(room: Room, action: "go" | "end" | "cancel" | "delete") {
    const labels = { go: "iniciar", end: "encerrar", cancel: "cancelar", delete: "excluir" };
    if (!confirm("Deseja " + labels[action] + " o registro desta sala?")) return;
    try {
      const path = "/v1/rooms/" + room.id + (action === "delete" ? "" : "/" + action);
      await request(path, action === "delete" ? "DELETE" : "POST", { actorId: "owner" });
      await refresh(); setMessage("Registro da sala atualizado.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao atualizar sala."); }
  }

  async function editRoom(room: Room) {
    const roomCode = prompt("ID/código da sala:", room.roomCode);
    if (roomCode === null) return;
    const password = prompt("Senha da sala:", room.password);
    if (password === null) return;
    const capacityText = prompt("Capacidade (2 a 100):", String(room.capacity));
    if (capacityText === null) return;
    const capacity = Number(capacityText);
    if (!Number.isInteger(capacity) || capacity < 2 || capacity > 100) {
      setMessage("Capacidade inválida. Use um número inteiro entre 2 e 100.");
      return;
    }
    try {
      await request("/v1/rooms/" + room.id, "PATCH", { actorId: "owner", roomCode, password, capacity });
      await refresh();
      setMessage("Dados da sala atualizados.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao editar sala."); }
  }

  async function updateRequest(item: RoomRequest, status: string) {
    try {
      const externalRoomId = status === "completed" ? (prompt("Informe o ID real da sala externa:") || "").trim() : item.externalRoomId || undefined;
      if (status === "completed" && !externalRoomId) return;
      await request("/v1/room-requests/" + item.id, "PATCH", { status, ...(externalRoomId ? { externalRoomId } : {}) });
      await refresh(); setMessage("Solicitação atualizada.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao atualizar solicitação."); }
  }

  async function saveRotation() {
    try {
      const result = await request("/v1/rotation", "PUT", rotation);
      setRotation(result.rotation); setMessage("Rotação salva na API.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao salvar rotação."); }
  }

  async function advanceRotation() {
    try { const result = await request("/v1/rotation/advance", "POST", {}); setRotation(result.rotation); setMessage("Rotação avançada."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao avançar."); }
  }

  async function generateIntegrationKey() {
    if (!confirm("Gerar uma nova API Key de Salas? A chave anterior será invalidada imediatamente.")) return;
    try {
      const result = await request("/v1/integration-key/generate", "POST", {});
      setNewIntegrationKey(result.key);
      setIntegrationStatus({ active: true, generatedAt: result.generatedAt });
      setMessage("API Key de Salas gerada. Copie agora: ela não será exibida novamente.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao gerar API Key."); }
  }

  async function generateAccessKey() {
    try { const result = await request("/v1/keys/generate", "POST", {}); setNewAccessKey(result.key); await refresh(); setMessage("Chave de uso único gerada. Copie agora."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao gerar chave."); }
  }

  const activeRooms = rooms.filter(room => ["waiting", "running"].includes(room.status)).length;
  const nav: { id: Tab; label: string; icon: any }[] = [
    { id: "overview", label: "Visão geral", icon: Activity }, { id: "modes", label: "Modos", icon: Boxes },
    { id: "rooms", label: "Salas", icon: Play }, { id: "requests", label: "Solicitações", icon: Clock3 },
    { id: "rotation", label: "Rotação", icon: RefreshCw }, { id: "keys", label: "Chaves API", icon: KeyRound }
  ];

  return <main className="min-h-screen bg-[#090c10] px-4 py-6 text-white sm:px-8">
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs tracking-[.22em] text-violet-400">ZYPHOR SALAS • OWNER PANEL</p><h1 className="mt-2 text-2xl font-semibold">Central de gerenciamento</h1><p className="mt-1 text-sm text-slate-400">Controle dos modos, registros, solicitações, rotação e chaves da API própria.</p></div>
        <a href="../" className={button}><ArrowLeft size={15} className="mr-2 inline"/>Dashboard</a>\n        <a href="/owner/loja" className={button}>Loja e Pix</a>
      </header>

      {!key ? <section className="max-w-xl rounded-2xl border border-white/10 bg-white/[.03] p-5">
        <div className="flex items-center gap-2"><ShieldCheck className="text-violet-300"/><h2 className="font-semibold">Acesso do proprietário</h2></div>
        <p className="mt-2 text-sm text-slate-400">A chave de proprietário é criada pela própria API. Ela não é a chave interna usada pelo bot.</p>
        <label className="mt-5 block text-xs text-slate-400">Chave de proprietário existente</label><input value={keyInput} onChange={e=>setKeyInput(e.target.value)} placeholder="ZYP-..." className={field+" mt-2"}/>
        <button onClick={()=>void connect()} className="mt-3 rounded-xl border border-violet-400/40 px-4 py-2.5 text-sm text-violet-200">Validar chave</button>
        <div className="my-5 border-t border-white/10"/>
        <label className="block text-xs text-slate-400">Código inicial privado (OWNER_SETUP_SECRET)</label><input type="password" value={setupSecret} onChange={e=>setSetupSecret(e.target.value)} placeholder="Código configurado somente na hospedagem da API" className={field+" mt-2"}/>
        <button onClick={()=>void generateOwnerKey()} disabled={!apiUrl||!setupSecret.trim()} className="mt-3 rounded-xl bg-violet-300 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-40">Gerar primeira chave ZYPhor</button>
      </section> : <>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/[.04] p-4">
          <div className="flex items-center gap-2 text-sm text-emerald-200"><ShieldCheck size={17}/> Proprietário autenticado • API conectada</div>
          <div className="flex gap-2"><button onClick={()=>void refresh()} className={button} disabled={loading}><RefreshCw size={14} className="mr-1 inline"/>{loading?"Atualizando":"Atualizar dados"}</button><button onClick={()=>{sessionStorage.removeItem("zyphor_owner_key");setKey("");setKeyInput("");}} className={button}>Sair</button></div>
        </div>
        <nav className="flex gap-2 overflow-x-auto pb-1">{nav.map(item=><button key={item.id} onClick={()=>setTab(item.id)} className={"flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm "+(tab===item.id?"bg-violet-300 font-semibold text-slate-950":"border border-white/10 text-slate-300 hover:border-violet-400/40")}><item.icon size={15}/>{item.label}</button>)}</nav>

        {tab==="overview" && <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[["Modos",modes.length],["Salas registradas",rooms.length],["Salas ativas",activeRooms],["Solicitações",requests.length]].map(([label,value])=><article key={String(label)} className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><p className="text-sm text-slate-400">{label}</p><p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p></article>)}
          <article className="rounded-2xl border border-white/10 bg-white/[.03] p-5 sm:col-span-2 xl:col-span-4"><p className="text-sm text-slate-400">Rotação atual</p><p className="mt-2 text-xl font-semibold">{rotation.currentMode?.name || "Nenhum modo selecionado"}</p><p className="mt-1 text-xs text-slate-500">{rotation.enabled?"Automática ativa":"Pausada"} · Próximo: {rotation.nextMode?.name || "—"}</p></article>
        </section>}

        {tab==="modes" && <section className="grid gap-4 xl:grid-cols-[minmax(280px,380px)_1fr]">
          <div className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><h2 className="font-semibold">{editingMode?"Editar modo":"Criar modo"}</h2><div className="mt-4 space-y-3">
            <input disabled={!!editingMode} value={modeId} onChange={e=>setModeId(e.target.value)} placeholder="ID único (ex.: md1)" className={field}/>
            <input value={modeName} onChange={e=>setModeName(e.target.value)} placeholder="Nome do modo" className={field}/>
            <input value={description} onChange={e=>setDescription(e.target.value)} placeholder="Descrição" className={field}/>
            <label className="block text-xs text-slate-400">Configurações independentes em JSON</label><textarea rows={9} value={settings} onChange={e=>setSettings(e.target.value)} className={field+" font-mono text-xs"}/>
            <div className="flex gap-2"><button onClick={()=>void saveMode()} className="rounded-xl bg-violet-300 px-4 py-2.5 text-sm font-semibold text-slate-950"><Save size={14} className="mr-1 inline"/>Salvar</button>{editingMode&&<button onClick={()=>{setEditingMode("");setModeId("");setModeName("");setDescription("");setSettings("{}");}} className={button}>Cancelar</button>}</div>
          </div></div>
          <div className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><h2 className="font-semibold">Todos os modos ({modes.length})</h2><div className="mt-3 divide-y divide-white/10">{modes.map(mode=><div key={mode.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{mode.name}</p><p className="mt-1 text-xs text-slate-500">{mode.id} · {mode.description||"Sem descrição"}</p></div><div className="flex gap-2"><button className={button} onClick={()=>{setEditingMode(mode.id);setModeId(mode.id);setModeName(mode.name);setDescription(mode.description||"");setSettings(JSON.stringify(mode.settings||{},null,2));}}>Editar</button><button className={button} onClick={()=>void deleteMode(mode.id)}><Trash2 size={14}/></button></div></div>)}{!modes.length&&<p className="py-8 text-center text-sm text-slate-500">Nenhum modo cadastrado.</p>}</div></div>
        </section>}

        {tab==="rooms" && <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><h2 className="font-semibold">Todos os registros de salas ({rooms.length})</h2><div className="mt-4 space-y-3">{rooms.map(room=><article key={room.id} className="rounded-xl border border-white/10 bg-black/20 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{room.serverName} · {room.modeId}</p><p className="mt-1 break-all font-mono text-[11px] text-slate-500">{room.id}</p><p className="mt-2 text-xs text-slate-400">ID da sala: {room.roomCode} · Senha: {room.password} · Participantes: {room.participants?.length||0}/{room.capacity}</p><p className="mt-1 text-xs text-slate-500">Criador Discord: {room.creatorId}</p>{room.participants?.length ? <p className="mt-2 text-xs text-slate-400">Participantes: {room.participants.map(p=>p.name).join(", ")}</p> : <p className="mt-2 text-xs text-slate-600">Nenhum participante registrado.</p>}</div><span className="rounded-full border border-white/10 px-3 py-1 text-xs text-violet-200">{room.status}</span></div><div className="mt-3 flex flex-wrap gap-2">{!["finished","cancelled"].includes(room.status)&&<button onClick={()=>void editRoom(room)} className={button}>Editar dados</button>}{room.status==="waiting"&&<button onClick={()=>void roomAction(room,"go")} className={button}><Play size={13} className="mr-1 inline"/>Iniciar</button>}{["waiting","running"].includes(room.status)&&<><button onClick={()=>void roomAction(room,"end")} className={button}>Encerrar</button><button onClick={()=>void roomAction(room,"cancel")} className={button}>Cancelar</button></>}{room.status!=="running"&&<button onClick={()=>void roomAction(room,"delete")} className={button}><Trash2 size={13} className="mr-1 inline"/>Excluir registro</button>}</div></article>)}{!rooms.length&&<p className="py-10 text-center text-sm text-slate-500">Nenhuma sala registrada na API.</p>}</div></section>}

        {tab==="requests" && <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><h2 className="font-semibold">Solicitações ({requests.length})</h2><div className="mt-4 space-y-3">{requests.map(item=><article key={item.id} className="rounded-xl border border-white/10 p-4"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-medium">{item.playerName} · {item.modeId}</p><p className="mt-1 break-all text-[11px] text-slate-500">{item.id}</p></div><span className="text-xs text-violet-200">{item.status}</span></div><p className="mt-2 text-xs text-slate-500">ID externo: {item.externalRoomId||"Não informado"}</p><div className="mt-3 flex flex-wrap gap-2">{(["queued","processing","rejected"] as const).filter(s=>s!==item.status).map(s=><button key={s} onClick={()=>void updateRequest(item,s)} className={button}>{s==="queued"?"Na fila":s==="processing"?"Processar":"Rejeitar"}</button>)}{item.status!=="completed"&&<button onClick={()=>void updateRequest(item,"completed")} className={button}>Concluir com ID real</button>}</div></article>)}{!requests.length&&<p className="py-10 text-center text-sm text-slate-500">Nenhuma solicitação registrada.</p>}</div></section>}

        {tab==="rotation" && <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Rotação de modos ZYPhor</h2><p className="mt-1 text-xs text-slate-500">A rotação altera o modo atual registrado pela API.</p></div><button onClick={()=>void advanceRotation()} className={button}><RefreshCw size={14} className="mr-1 inline"/>Avançar agora</button></div><label className="mt-5 block text-xs text-slate-400">Intervalo em minutos</label><input type="number" min="1" max="10080" value={rotation.intervalMinutes} onChange={e=>setRotation({...rotation,intervalMinutes:Number(e.target.value)})} className={field+" mt-2 max-w-xs"}/><label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={rotation.enabled} onChange={e=>setRotation({...rotation,enabled:e.target.checked})}/> Ativar rotação automática</label><h3 className="mt-5 font-medium">Ordem dos modos</h3><div className="mt-2 grid gap-2 sm:grid-cols-2">{modes.map(mode=><label key={mode.id} className="flex items-center gap-2 rounded-xl border border-white/10 p-3 text-sm"><input type="checkbox" checked={rotation.modeIds.includes(mode.id)} onChange={e=>setRotation({...rotation,modeIds:e.target.checked?[...rotation.modeIds,mode.id]:rotation.modeIds.filter(id=>id!==mode.id)})}/>{mode.name}<span className="ml-auto text-xs text-slate-500">{mode.id}</span></label>)}</div><button onClick={()=>void saveRotation()} className="mt-5 rounded-xl bg-violet-300 px-4 py-2.5 text-sm font-semibold text-slate-950"><Save size={14} className="mr-1 inline"/>Salvar rotação</button><p className="mt-4 text-xs text-slate-500">Atual: {rotation.currentMode?.name||"—"} · Próximo: {rotation.nextMode?.name||"—"} · Próxima troca: {rotation.nextRotationAt?new Date(rotation.nextRotationAt).toLocaleString("pt-BR"):"—"}</p></section>}

        {tab==="keys" && <section className="grid gap-4 lg:grid-cols-2"><article className="rounded-2xl border border-violet-400/30 bg-violet-500/[.06] p-5 lg:col-span-2"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">API Key de Salas</h2><p className="mt-2 max-w-2xl text-sm text-slate-400">Chave persistente para autenticar os bots e integrações ZYPhor nas rotas administrativas da API. É diferente da chave de proprietário e da chave de uso único.</p><p className="mt-3 text-xs text-slate-500">Status: {integrationStatus?.active?"Ativa":"Ainda não gerada"} · {integrationStatus?.generatedAt?"Criada em "+new Date(integrationStatus.generatedAt).toLocaleString("pt-BR"):""}</p></div><button onClick={()=>void generateIntegrationKey()} className="rounded-xl bg-violet-400 px-4 py-2.5 text-sm font-semibold text-slate-950"><KeyRound size={14} className="mr-1 inline"/>Gerar nova API Key</button></div>{newIntegrationKey&&<div className="mt-4 rounded-xl border border-violet-400/30 bg-black/30 p-4"><p className="mb-2 text-xs text-violet-200">Copie agora — esta chave será exibida somente uma vez.</p><code className="block break-all text-xs text-white">{newIntegrationKey}</code><button onClick={()=>void navigator.clipboard.writeText(newIntegrationKey)} className="mt-3 rounded-lg border border-violet-400/40 px-3 py-2 text-xs text-violet-200">Copiar API Key</button></div>}<p className="mt-3 text-xs text-amber-200/80">A chave concede acesso administrativo à API. Guarde-a somente nas variáveis privadas dos serviços; nunca no navegador ou no GitHub.</p></article><article className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><h2 className="font-semibold">Chave de uso único</h2><p className="mt-2 text-sm text-slate-400">Gera uma chave para registrar uma solicitação. Uma nova chave invalida a anterior; após o uso, ela é consumida.</p><p className="mt-3 text-xs text-slate-500">Ativa: {accessStatus?.active?"Sim":"Não"} · Próxima geração: {accessStatus?.nextAllowedAt?new Date(accessStatus.nextAllowedAt).toLocaleString("pt-BR"):"Liberada"}</p><button onClick={()=>void generateAccessKey()} className="mt-4 rounded-xl bg-violet-300 px-4 py-2.5 text-sm font-semibold text-slate-950"><KeyRound size={14} className="mr-1 inline"/>Gerar chave</button>{newAccessKey&&<div className="mt-4 rounded-xl border border-violet-400/30 p-3"><code className="break-all text-xs text-violet-200">{newAccessKey}</code><button onClick={()=>void navigator.clipboard.writeText(newAccessKey)} className="mt-2 block text-xs text-violet-200 underline">Copiar chave</button></div>}</article><article className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><h2 className="font-semibold">Chave de proprietário</h2><p className="mt-2 text-sm text-slate-400">A chave administrativa da sessão autoriza o Dashboard. Gerar outra substitui a anterior e há cooldown de um minuto.</p><button onClick={()=>void generateOwnerKey()} className={button+" mt-4"}>Gerar nova chave de proprietário</button>{newOwnerKey&&<div className="mt-4 rounded-xl border border-violet-400/30 p-3"><code className="break-all text-xs text-violet-200">{newOwnerKey}</code><button onClick={()=>void navigator.clipboard.writeText(newOwnerKey)} className="mt-2 block text-xs text-violet-200 underline">Copiar chave</button></div>}</article></section>}
      </>}

      {message&&<div className="rounded-xl border border-white/10 bg-white/[.03] p-3 text-sm text-violet-100">{message}</div>}
      <footer className="border-t border-white/10 pt-4 text-xs text-slate-600">ZYPhor Salas • Owner Panel • Chaves privadas não são gravadas no repositório.</footer>
    </div>
  </main>;
}
