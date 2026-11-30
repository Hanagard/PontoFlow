import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiPost } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/components/States";

type QuoteForm = { company_name: string; contact_name: string; email: string; phone: string; employee_count: number; message?: string; website?: string; privacy_accepted: boolean };

export default function Orcamento() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = useMutation({
    mutationFn: (payload: QuoteForm) => apiPost<{ id: string; status: string }>("/saas/quote-requests", payload),
    onSuccess: () => { setError(null); setSent(true); },
    onError: (err) => setError(errorMessage(err, "Não foi possível enviar. Tente novamente.")),
  });
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(null);
    const data = new FormData(event.currentTarget);
    send.mutate({ company_name: String(data.get("company_name")), contact_name: String(data.get("contact_name")), email: String(data.get("email")), phone: String(data.get("phone")), employee_count: Number(data.get("employee_count")), message: String(data.get("message") || ""), website: String(data.get("website") || ""), privacy_accepted: data.get("privacy_accepted") === "on" });
  };
  return <main className="min-h-screen bg-slate-50 px-5 py-10 sm:px-8 sm:py-16">
    <div className="mx-auto max-w-5xl">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-950"><ArrowLeft size={16} /> Voltar ao Ponto Flow</Link>
      <div className="mt-8 grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="bg-[#0d1728] p-7 text-white sm:p-10"><Link to="/" className="text-lg font-extrabold">Ponto<span className="text-emerald-300">Flow</span></Link><p className="mt-12 text-xs font-extrabold uppercase tracking-[0.16em] text-emerald-300">Plano sob medida</p><h1 className="mt-3 text-3xl font-extrabold leading-tight">Vamos encontrar a faixa certa para sua equipe.</h1><p className="mt-4 text-sm leading-6 text-slate-300">Conte quantos funcionários precisam registrar ponto. Nossa equipe poderá avaliar o tamanho da operação e preparar uma proposta.</p><div className="mt-8 space-y-3 text-sm text-slate-200"><p className="flex gap-2"><CheckCircle2 className="size-5 shrink-0 text-emerald-300" /> Valor alinhado ao número de funcionários</p><p className="flex gap-2"><CheckCircle2 className="size-5 shrink-0 text-emerald-300" /> Espaço para informar suas necessidades</p><p className="flex gap-2"><CheckCircle2 className="size-5 shrink-0 text-emerald-300" /> Sem compromisso ao solicitar</p></div></aside>
        <section className="p-6 sm:p-10">
          {sent ? <div className="grid min-h-[420px] content-center justify-items-center text-center"><span className="grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 size={28} /></span><h2 className="mt-5 text-2xl font-extrabold">Pedido recebido</h2><p className="mt-2 max-w-sm text-sm leading-6 text-slate-600">Obrigado pelo interesse no Ponto Flow. Os dados foram registrados para que a equipe possa preparar o orçamento.</p><Link to="/" className="mt-6 text-sm font-bold text-emerald-700 hover:underline">Voltar à apresentação</Link></div> : <><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-700">Solicitar orçamento</p><h2 className="mt-2 text-2xl font-extrabold">Fale sobre sua empresa</h2><p className="mt-2 text-sm text-slate-600">Preencha os dados e retornaremos com uma proposta.</p>
            <form onSubmit={submit} className="mt-7 space-y-4">
              <div className="pointer-events-none absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true"><Label htmlFor="website">Deixe este campo em branco</Label><Input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
              <div className="space-y-1.5"><Label htmlFor="company_name">Empresa</Label><Input id="company_name" name="company_name" autoComplete="organization" minLength={2} maxLength={120} required placeholder="Nome da empresa" /></div>
              <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-1.5"><Label htmlFor="contact_name">Seu nome</Label><Input id="contact_name" name="contact_name" autoComplete="name" minLength={2} maxLength={120} required placeholder="Nome do contato" /></div><div className="space-y-1.5"><Label htmlFor="employee_count">Funcionários</Label><Input id="employee_count" name="employee_count" type="number" min="0" max="1000000" required placeholder="Ex.: 25" /></div></div>
              <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-1.5"><Label htmlFor="email">E-mail para retorno</Label><Input id="email" name="email" type="email" autoComplete="email" required placeholder="voce@empresa.com.br" /></div><div className="space-y-1.5"><Label htmlFor="phone">Telefone / WhatsApp</Label><Input id="phone" name="phone" type="tel" autoComplete="tel" minLength={8} maxLength={30} required placeholder="(00) 00000-0000" /></div></div>
              <div className="space-y-1.5"><Label htmlFor="message">O que sua empresa precisa? <span className="font-normal text-slate-500">(opcional)</span></Label><Textarea id="message" name="message" maxLength={1000} rows={3} placeholder="Conte um pouco sobre sua rotina ou dúvidas." /></div>
              <label className="flex items-start gap-2 text-xs leading-5 text-slate-600"><input type="checkbox" name="privacy_accepted" required className="mt-1" /> Aceito o uso dos meus dados para retorno sobre este orçamento. Os dados serão apagados após 180 dias.</label>
              {error && <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">{error}</p>}
              <Button type="submit" size="lg" className="w-full bg-emerald-600 text-white hover:bg-emerald-700" disabled={send.isPending}>{send.isPending && <Loader2 className="size-4 animate-spin" />} Enviar pedido de orçamento</Button>
              <p className="text-center text-xs leading-5 text-slate-500">Usaremos seus dados apenas para responder a esta solicitação.</p>
            </form></>}
        </section>
      </div>
    </div>
  </main>;
}

