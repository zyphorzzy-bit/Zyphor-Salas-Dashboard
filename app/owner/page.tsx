"use client";

import { useEffect, useState } from "react";
import { KeyRound, Plus, Save, Trash2, Pencil, RefreshCw, ShieldCheck } from "lucide-react";

type Mode = { id: string; name: string; description?: string; settings?: Record<string, unknown>; createdAt?: string };
const DEFAULT_SETTINGS = JSON.stringify({ armas: [], coletes: [], capacetes: [], gelos: [] }, null, 2);

export default function OwnerPage() {
  const [apiUrl, setApiUrl] = useState("");
  const [key, setKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [newKey, setNewKey] = useState("");
  const [message, setMessage] = useState("");
  const [modes, setModes] = useState<Mode[]>([]);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [editing, setEditing] = useState("");

  useEffect(() => {
    const savedUrl = localStorage.getItem("zyphor_api_url") || "";
    const savedKey = sessionStorage.getItem("zyphor_owner_key") || "";
    setApiUrl(savedUrl);
    setKey(savedKey);
    setKeyInput(savedKey);
  }, []);

  async function request(path: string, method = "GET", body?: unknown, token = key) {
    if (!apiUrl) throw new Error("Configure a URL da API primeiro na página Integrações.");
    const response = await fetch(apiUrl.replace(/\/+$/, "") + path, {
      method,
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: "Bearer " + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store"
    });
    const raw = await response.text();
    let data: any = {};
    try { data = raw ? JSON.parse(raw) : {}; }
    catch {
      if (/<!doctype html|<html[\\s>]/i.test(raw)) {
        throw new Error("Recebi HTML em vez de JSON. A URL salva não é o domínio da API Zyphor-Salas-Api ou a rota não existe.");
      }
      throw new Error("A API respondeu em formato inválido. Verifique se o servidor está iniciado.");
    }
    if (!response.ok) throw new Error(data.message || "A API recusou a operação (HTTP " + response.status + ").");
    return data;
  }

  async function refresh(token = key) {
    const data = await request("/v1/modes?limit=100", "GET", undefined, token);
    setModes(Array.isArray(data.modes) ? data.modes : []);
  }

  async function connect() {
    try {
      await refresh(keyInput.trim());
      setKey(keyInput.trim());
      sessionStorage.setItem("zyphor_owner_key", keyInput.trim());
      setMessage("Chave validada. Gerenciamento liberado.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao validar chave."); }
  }

  async function generate() {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (key) headers.Authorization = "Bearer " + key;
      else headers["X-Owner-Setup-Secret"] = setupSecret.trim();
      const response = await fetch(apiUrl.replace(/\/+$/, "") + "/public/owner-key/generate", { method: "POST", headers, body: "{}", cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Não foi possível gerar a chave.");
      setNewKey(data.key);
      setKey(data.key); setKeyInput(data.key);
      sessionStorage.setItem("zyphor_owner_key", data.key);
      setSetupSecret("");
      setMessage("Chave gerada. A anterior foi revogada. Copie e guarde esta chave agora.");
      await refresh(data.key);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao gerar chave."); }
  }

  function resetForm() { setEditing(""); setId(""); setName(""); setDescription(""); setSettings(DEFAULT_SETTINGS); }

  async function saveMode() {
    try {
      const parsed = JSON.parse(settings);
      const body = { name: name.trim(), description: description.trim(), settings: parsed };
      if (!body.name) throw new Error("Informe o nome do modo.");
      if (editing) await request("/v1/modes/" + encodeURIComponent(editing), "PATCH", body);
      else await request("/v1/modes", "POST", { ...body, id: id.trim().toLowerCase() });
      setMessage(editing ? "Modo atualizado." : "Modo criado.");
      resetForm();
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Erro ao salvar modo."); }
  }

  function editMode(mode: Mode) {
    setEditing(mode.id); setId(mode.id); setName(mode.name); setDescription(mode.description || "");
    setSettings(JSON.stringify(mode.settings || {}, null, 2));
  }

  async function removeMode(modeId: string) {
    if (!confirm("Excluir o modo " + modeId + "?")) return;
    try { await request("/v1/modes/" + encodeURIComponent(modeId), "DELETE"); setMessage("Modo excluído."); await refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Erro ao excluir."); }
  }

  return <main className="min-h-screen bg-[#090c10] px-4 py-8 text-white sm:px-8">
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex items-center justify-between"><div><p className="text-xs tracking-[.2em] text-cyan-400">ZYPHOR SALAS</p><h1 className="mt-2 text-2xl font-semibold">Painel do proprietário</h1><p className="mt-1 text-sm text-slate-400">Chave administrativa e gerenciamento de modos.</p></div><a href="../" className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300">Voltar ao Dashboard</a></header>
      {!key ? <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
        <div className="flex items-center gap-2"><KeyRound className="text-cyan-300"/><h2 className="font-semibold">Acesso de proprietário</h2></div>
        <label className="mt-5 block text-xs text-slate-400">Chave de proprietário</label><input value={keyInput} onChange={e=>setKeyInput(e.target.value)} placeholder="ZYP-..." className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm"/>
        <button onClick={()=>void connect()} className="mt-3 rounded-lg border border-cyan-400/40 px-4 py-2 text-sm text-cyan-200">Validar chave</button>
        <div className="my-5 border-t border-white/10"/>
        <label className="block text-xs text-slate-400">Código inicial privado configurado na hospedagem da API</label><input type="password" value={setupSecret} onChange={e=>setSetupSecret(e.target.value)} placeholder="Código de configuração inicial" className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm"/>
        <button onClick={()=>void generate()} disabled={!apiUrl||!setupSecret.trim()} className="mt-3 rounded-lg bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-40">Gerar minha KEY</button>
      </section> : <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
        <div className="flex items-center justify-between"><div className="flex items-center gap-2"><ShieldCheck className="text-emerald-300"/><h2 className="font-semibold">Acesso administrativo ativo</h2></div><button onClick={()=>void generate()} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Gerar nova KEY</button></div>
        <p className="mt-2 text-xs text-slate-400">Gerar outra KEY revoga permanentemente a anterior. Há intervalo obrigatório de 1 minuto.</p>
        <button onClick={()=>{sessionStorage.removeItem("zyphor_owner_key");setKey("");setKeyInput("");setMessage("Sessão encerrada.");}} className="mt-3 text-xs text-cyan-300 underline">Sair do painel</button>
      </section>}
      {newKey && <section className="rounded-xl border border-cyan-400/30 bg-cyan-400/[.05] p-4"><p className="text-sm font-semibold text-cyan-200">Sua nova KEY — copie agora</p><code className="mt-2 block break-all rounded-lg bg-black/40 p-3 text-xs">{newKey}</code><button onClick={()=>void navigator.clipboard.writeText(newKey)} className="mt-2 text-xs text-cyan-200 underline">Copiar KEY</button></section>}
      {message && <p className="rounded-lg border border-white/10 p-3 text-sm text-amber-200">{message}</p>}
      {key && <>
        <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
          <div className="flex items-center justify-between"><h2 className="font-semibold">{editing ? "Editar modo" : "Criar modo"}</h2><button onClick={()=>void refresh()} className="rounded-lg border border-white/10 p-2"><RefreshCw size={16}/></button></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-slate-400">ID do modo<input disabled={!!editing} value={id} onChange={e=>setId(e.target.value)} placeholder="md1" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white disabled:opacity-50"/></label>
            <label className="text-xs text-slate-400">Nome<input value={name} onChange={e=>setName(e.target.value)} placeholder="Nome do modo" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white"/></label>
            <label className="text-xs text-slate-400 sm:col-span-2">Descrição<input value={description} onChange={e=>setDescription(e.target.value)} placeholder="Descrição" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white"/></label>
            <label className="text-xs text-slate-400 sm:col-span-2">Configurações (JSON: armas, coletes, capacetes, gelos, regras, capacidade)<textarea rows={8} value={settings} onChange={e=>setSettings(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-xs text-cyan-200"/></label>
          </div>
          <div className="mt-3 flex gap-2"><button onClick={()=>void saveMode()} className="rounded-lg bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950"><Save size={15} className="mr-2 inline"/>{editing?"Salvar alterações":"Criar modo"}</button>{editing&&<button onClick={resetForm} className="rounded-lg border border-white/10 px-4 py-2.5 text-sm">Cancelar</button>}</div>
        </section>
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[.03]"><div className="border-b border-white/10 px-5 py-4 font-semibold">Modos cadastrados ({modes.length})</div>{modes.map(mode=><div key={mode.id} className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4 last:border-0"><div><p className="font-medium">{mode.name}</p><p className="mt-1 text-xs text-slate-500">{mode.id} · {mode.description||"Sem descrição"}</p></div><div className="flex gap-2"><button onClick={()=>editMode(mode)} className="rounded-lg border border-white/10 p-2" aria-label="Editar"><Pencil size={15}/></button><button onClick={()=>void removeMode(mode.id)} className="rounded-lg border border-red-400/20 p-2 text-red-300" aria-label="Excluir"><Trash2 size={15}/></button></div></div>)}{!modes.length&&<p className="p-7 text-center text-sm text-slate-500">Nenhum modo cadastrado.</p>}</section>
      </>}
      <p className="text-xs text-slate-600">A KEY fica somente na sessão atual do navegador. A chave secreta API_KEY nunca é enviada ao Dashboard.</p>
    </div>
  </main>;
}
