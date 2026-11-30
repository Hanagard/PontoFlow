import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiPost } from "@/lib/api";
import { beginSession } from "@/lib/session";
import type { Me } from "@/lib/types";
import { Button } from "@/components/ui/button";
export default function VerificarEmail() {
  const [msg,setMsg]=useState("Confirmando seu e-mail…"); const navigate=useNavigate();
  const token=new URLSearchParams(window.location.hash.slice(1)).get("token");
  const [email,setEmail]=useState(""); const [busy,setBusy]=useState(false);
  async function verify(){ if(!token){setMsg("Link inválido ou expirado.");return;} try { const me=await apiPost<Me>("/auth/verify-email",{token}); await beginSession(); navigate(me.role==="super_admin"?"/saas":"/painel",{replace:true}); } catch(e){setMsg("Não foi possível confirmar. O link pode ter expirado.");}}
  useEffect(()=>{void verify();}, []);
  async function resend(e:React.FormEvent){e.preventDefault();setBusy(true);try{await apiPost("/auth/resend-verification",{email});setMsg("Se houver uma conta pendente, enviaremos a confirmação.");}catch{setMsg("Tente novamente mais tarde.");}finally{setBusy(false);}}
  return <main className="mx-auto max-w-md px-6 py-20 text-center"><h1 className="text-2xl font-bold">Confirmação de e-mail</h1><p className="my-5">{msg}</p>{!token&&<form onSubmit={resend} className="space-y-3"><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="w-full rounded border p-2" placeholder="Seu e-mail"/><Button disabled={busy}>Reenviar link</Button></form>}<Link to="/login" className="mt-6 block">Ir para entrar</Link></main>
}
