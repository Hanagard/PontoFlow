import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiPost } from "@/lib/api";
import { beginSession } from "@/lib/session";
import { homeFor } from "@/hooks/useMe";
import type { Me } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage } from "@/components/States";

export default function CadastroEmpresa() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const createAccount = useMutation({
    mutationFn: (payload: { company_name: string; name: string; email: string; password: string }) => apiPost<{ status: string }>("/auth/signup", payload),
    onSuccess: () => { navigate("/cadastro-pendente", { replace: true }); },
    onError: (err) => setError(errorMessage(err, "Não foi possível criar a conta. Confira os dados e tente novamente.")),
  });
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(null);
    const data = new FormData(event.currentTarget);
    createAccount.mutate({ company_name: String(data.get("company")), name: String(data.get("name")), email: String(data.get("email")), password: String(data.get("password")) });
  };
  return <main className="grid min-h-screen bg-slate-50 lg:grid-cols-[0.85fr_1fr]">
    <aside className="hidden flex-col justify-between bg-[#0d1728] p-12 text-white lg:flex"><Link to="/" className="flex items-center gap-2.5"><span className="grid size-10 place-items-center rounded-xl bg-emerald-400 font-mono text-sm font-black text-emerald-950">PF</span><span className="text-lg font-extrabold">Ponto<span className="text-emerald-300">Flow</span></span></Link><div className="max-w-md"><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-emerald-300">Comece por aqui</p><h1 className="mt-4 text-4xl font-extrabold leading-tight">Um lugar mais claro para acompanhar a jornada.</h1><p className="mt-5 leading-7 text-slate-300">Crie a empresa e o acesso do primeiro administrador. Depois, você poderá cadastrar sua equipe e configurar as jornadas.</p><div className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm text-slate-200"><ShieldCheck className="size-5 shrink-0 text-emerald-300" /> Cada empresa mantém seus dados e seus usuários organizados por perfil.</div></div><p className="text-xs text-slate-500">Ponto Flow · Gestão de jornada</p></aside>
    <section className="flex items-center justify-center px-5 py-12 sm:px-8"><div className="w-full max-w-md">
      <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-950"><ArrowLeft size={16} /> Voltar à apresentação</Link>
      <div className="mb-7"><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-700">Cadastro da empresa</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight">Crie seu acesso</h2><p className="mt-2 text-sm leading-6 text-slate-600">O administrador poderá adicionar funcionários após entrar no sistema.</p></div>
      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="space-y-1.5"><Label htmlFor="company">Nome da empresa</Label><Input id="company" name="company" autoComplete="organization" minLength={2} maxLength={120} required placeholder="Sua empresa" /></div>
        <div className="space-y-1.5"><Label htmlFor="name">Seu nome</Label><Input id="name" name="name" autoComplete="name" minLength={2} maxLength={120} required placeholder="Nome do administrador" /></div>
        <div className="space-y-1.5"><Label htmlFor="email">E-mail de acesso</Label><Input id="email" name="email" type="email" autoComplete="email" required placeholder="voce@empresa.com.br" /></div>
        <div className="space-y-1.5"><Label htmlFor="password">Crie uma senha</Label><Input id="password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required placeholder="Pelo menos 12 caracteres" /><p className="text-xs text-slate-500">Use pelo menos 12 caracteres. A confirmação por e-mail será necessária antes de entrar.</p></div>
        {error && <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">{error}</p>}
        <Button type="submit" className="w-full bg-emerald-600 text-white hover:bg-emerald-700" size="lg" disabled={createAccount.isPending}>{createAccount.isPending && <Loader2 className="size-4 animate-spin" />} Criar conta da empresa</Button>
        <p className="text-center text-xs leading-5 text-slate-500">Ao continuar, você cria o espaço da empresa e a conta do administrador.</p>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">Já tem acesso? <Link className="font-bold text-emerald-700 hover:underline" to="/login">Entrar</Link></p>
    </div></section>
  </main>;
}

