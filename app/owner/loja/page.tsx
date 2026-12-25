"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, RefreshCw, Check, X } from "lucide-react";

const field="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400";
const button="rounded-xl border border-white/10 px-3 py-2 text-sm hover:border-cyan-400/50 disabled:opacity-40";
type Purchase={id:string;userId:string;platform:string;quantity:number;amount:number;status:string;createdAt:string};
export default function StoreOwnerPage(){
 const [apiUrl,setApiUrl]=useState(""); const [key,setKey]=useState("");
 const [price,setPrice]=useState("0"); const [pixKey,setPixKey]=useState("");
 const [receiver,setReceiver]=useState(""); const [city,setCity]=useState("BRASIL");
 const [purchases,setPurchases]=useState<Purchase[]>([]); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
 useEffect(()=>{setApiUrl(localStorage.getItem("zyphor_api_url")||"");setKey(sessionStorage.getItem("zyphor_owner_key")||"");},[]);
 const request=useCallback(async(path:string,method="GET",body?:unknown)=>{
  if(!apiUrl||!key)throw new Error("Configure a API e entre no Owner Panel primeiro.");
  const response=await fetch(apiUrl.replace(/\\/+$/,"")+path,{method,headers:{Authorization:"Bearer "+key,...(body===undefined?{}:{"Content-Type":"application/json"})},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});
  const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.message||"Falha na API.");return data;
 },[apiUrl,key]);
 const refresh=useCallback(async()=>{
  if(!apiUrl||!key)return;setBusy(true);
  try{const [s,p]=await Promise.all([request("/v1/store"),request("/v1/purchases")]);const store=s.store||{};setPrice(String(store.roomPrice||0));setPixKey(store.pixKey||"");setReceiver(store.pixReceiver||"");setCity(store.pixCity||"BRASIL");setPurchases(Array.isArray(p.purchases)?p.purchases:[]);setMessage("Loja sincronizada com a API.");}
  catch(e){setMessage(e instanceof Error?e.message:"Erro ao carregar loja.");}finally{setBusy(false);}
 },[apiUrl,key,request]);
 useEffect(()=>{if(apiUrl&&key)void refresh();},[apiUrl,key,refresh]);
 async function save(){try{const n=Number(price.replace(",","."));if(!Number.isFinite(n)||n<0.01||n>10000)throw new Error("Preço inválido.");await request("/v1/store","PUT",{roomPrice:n,pixKey,pixReceiver:receiver,pixCity:city});setMessage("Preço e dados Pix salvos.");await refresh();}catch(e){setMessage(e instanceof Error?e.message:"Falha ao salvar.");}}
 async function decide(id:string,action:"approve"|"reject"){try{await request("/v1/purchases/"+id+"/"+action,"POST",{});setMessage(action==="approve"?"Pagamento aprovado e saldo creditado.":"Compra recusada.");await refresh();}catch(e){setMessage(e instanceof Error?e.message:"Falha ao processar pedido.");}}
 const pending=purchases.filter(p=>p.status==="pending");
 return <main className="min-h-screen bg-[#090c10] px-4 py-6 text-white sm:px-8"><div className="mx-auto max-w-5xl space-y-5">
 <header className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs tracking-[.22em] text-cyan-400">ZYPHOR SALAS • LOJA</p><h1 className="mt-2 text-2xl font-semibold">Preços, Pix e pedidos</h1><p className="mt-1 text-sm text-slate-400">Configuração central compartilhada pelos bots.</p></div><Link href="/owner" className={button}><ArrowLeft size={14} className="mr-2 inline"/>Owner Panel</Link></header>
 {!key?<section className="rounded-2xl border border-amber-400/20 bg-white/[.03] p-5 text-sm text-amber-100">Entre primeiro no Owner Panel para validar sua chave administrativa. Depois abra esta página novamente.</section>:<>
 <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Configuração da loja</h2><button onClick={()=>void refresh()} className={button} disabled={busy}><RefreshCw size={14} className="mr-1 inline"/>Atualizar</button></div>
 <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-xs text-slate-400">Preço por sala (R$)<input className={field+" mt-2"} value={price} onChange={e=>setPrice(e.target.value)} inputMode="decimal" placeholder="1,50"/></label><label className="text-xs text-slate-400">Chave Pix<input className={field+" mt-2"} value={pixKey} onChange={e=>setPixKey(e.target.value)} placeholder="CPF, e-mail, telefone ou chave aleatória"/></label><label className="text-xs text-slate-400">Nome do recebedor<input className={field+" mt-2"} value={receiver} onChange={e=>setReceiver(e.target.value)} placeholder="Nome cadastrado no banco"/></label><label className="text-xs text-slate-400">Cidade<input className={field+" mt-2"} value={city} onChange={e=>setCity(e.target.value)} placeholder="BRASIL"/></label></div>
 <p className="mt-3 text-xs text-slate-500">O valor total é calculado automaticamente: quantidade × preço por sala. A aprovação manual credita o saldo; não aprove sem conferir o recebimento no banco.</p><button onClick={()=>void save()} className="mt-4 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950"><Save size={14} className="mr-1 inline"/>Salvar configurações</button></section>
 <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">Compras pendentes ({pending.length})</h2><span className="text-xs text-slate-500">Total de pedidos: {purchases.length}</span></div><div className="mt-4 space-y-3">{pending.map(p=><article key={p.id} className="rounded-xl border border-white/10 bg-black/20 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">{p.quantity} salas · R$ {Number(p.amount).toFixed(2).replace(".",",")}</p><p className="mt-1 text-xs text-slate-400">{p.platform} · usuário {p.userId}</p><p className="mt-1 break-all font-mono text-[10px] text-slate-600">{p.id}</p></div><div className="flex gap-2"><button onClick={()=>void decide(p.id,"approve")} className="rounded-xl bg-cyan-300 px-3 py-2 text-xs font-semibold text-slate-950"><Check size={13} className="mr-1 inline"/>Confirmar</button><button onClick={()=>void decide(p.id,"reject")} className={button}><X size={13} className="mr-1 inline"/>Recusar</button></div></div></article>)}{!pending.length&&<p className="py-8 text-center text-sm text-slate-500">Nenhuma compra aguardando confirmação.</p>}</div></section></>}
 {message&&<p className="rounded-xl border border-white/10 bg-white/[.03] p-3 text-sm text-cyan-100">{message}</p>}
 </div></main>;
}
