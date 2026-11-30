import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiPost } from "@/lib/api";
import { beginSession } from "@/lib/session";
import type { Me } from "@/lib/types";
import { Button } from "@/components/ui/button";
export default function ConfigurarSuperAdmin(){
 const [error,setError]=useState(""); const navigate=useNavigate();
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setError("");const d=new FormData(e.currentTarget);try{const me=await apiPost<Me>("/auth/bootstrap-super-admin",{name:d.get("name"),email:d.get("email"),password:d.get("password"),bootstrap_token:d.get("bootstrap_token")});await beginSession();navigate("/saas",{replace:true});}catch(err){setError(err instanceof Error?err.message:"Não foi possível configurar.");}}
 return <main className="mx-auto max-w-md px-6 py-16"><h1 className="text-2xl font-bold">Configurar super admin</h1><p className="my-3 text-sm">Use uma única vez após configurar o token de bootstrap no Render.</p><form onSubmit={submit} className="space-y-3"><input name="name" required minLength={2} className="w-full rounded border p-2" placeholder="Nome"/><input name="email" type="email" required className="w-full rounded border p-2" placeholder="E-mail"/><input name="password" type="password" required minLength={12} className="w-full rounded border p-2" placeholder="Senha (12+ caracteres)"/><input name="bootstrap_token" type="password" required minLength={32} className="w-full rounded border p-2" placeholder="Token temporário do Render"/>{error&&<p role="alert">{error}</p>}<Button className="w-full">Criar super admin</Button></form></main>
}
