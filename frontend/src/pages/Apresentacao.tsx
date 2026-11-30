import { ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, BarChart3, CalendarDays, Check, ChevronRight, Clock3, FileCheck2, Fingerprint, Menu, ShieldCheck, Users, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

const features = [
  { icon: Clock3, title: "Ponto simples e rastreável", text: "Entradas, intervalos e saídas com horário do servidor, recibos e histórico de cada marcação." },
  { icon: FileCheck2, title: "Ajustes com aprovação", text: "O funcionário pede uma correção com justificativa. A gestão analisa e cada decisão fica registrada." },
  { icon: BarChart3, title: "Jornada em um só lugar", text: "Acompanhe presença, atrasos, horas extras, banco de horas e pendências sem planilhas paralelas." },
  { icon: CalendarDays, title: "Escalas e calendário", text: "Configure jornadas, folgas e feriados para dar contexto aos registros e relatórios da equipe." },
  { icon: ShieldCheck, title: "Acesso por perfil", text: "Funcionários, gestores e administradores veem as funções adequadas ao seu papel." },
  { icon: Fingerprint, title: "Trilha de auditoria", text: "Consulte quem fez cada alteração e quando, com os eventos relevantes preservados." },
];

const problems = [
  ["Marcações espalhadas", "Centralize o ponto e os recibos digitais em uma rotina única para toda a equipe."],
  ["Correções sem histórico", "Organize solicitações, justificativas e aprovações com registro de cada decisão."],
  ["Falta de visibilidade", "Veja a situação da equipe e identifique pendências antes do fechamento do período."],
];

export default function Apresentacao() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-900">
      <header className="relative z-20 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Ponto Flow início">
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-500 font-mono text-sm font-black text-emerald-950">PF</span>
            <span className="text-lg font-extrabold tracking-tight">Ponto<span className="text-emerald-600">Flow</span></span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
            <a href="#funcionalidades" className="transition hover:text-slate-950">Funcionalidades</a>
            <a href="#solucoes" className="transition hover:text-slate-950">O que resolvemos</a>
            <a href="#como-funciona" className="transition hover:text-slate-950">Como funciona</a>
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <Link to="/login" className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100">Entrar</Link>
            <Link to="/orcamento" className="rounded-xl px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-50">Solicitar orçamento</Link>
            <Link to="/cadastro" className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700">Criar conta <ArrowUpRight size={16} /></Link>
          </div>
          <button aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg p-2 md:hidden">{menuOpen ? <X /> : <Menu />}</button>
        </div>
        {menuOpen && <div className="grid gap-1 border-t border-slate-100 bg-white p-4 md:hidden"><a onClick={() => setMenuOpen(false)} className="rounded-lg p-3 text-sm font-semibold" href="#funcionalidades">Funcionalidades</a><a onClick={() => setMenuOpen(false)} className="rounded-lg p-3 text-sm font-semibold" href="#solucoes">O que resolvemos</a><Link className="rounded-lg p-3 text-sm font-semibold" to="/login">Entrar</Link><Link className="rounded-lg p-3 text-sm font-bold text-emerald-800" to="/orcamento">Solicitar orçamento</Link><Link className="rounded-lg bg-slate-950 p-3 text-sm font-semibold text-white" to="/cadastro">Criar conta</Link></div>}
      </header>

      <section className="relative isolate bg-[#0d1728] text-white">
        <div className="pointer-events-none absolute -right-28 -top-40 size-[500px] rounded-full bg-emerald-400/10 blur-[100px]" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1fr_0.92fr] lg:gap-16 lg:py-28">
          <div className="relative z-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3.5 py-2 text-xs font-bold tracking-wide text-emerald-200"><span className="size-2 rounded-full bg-emerald-400" /> GESTÃO DE JORNADA MAIS CLARA</div>
            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-[-0.04em] sm:text-5xl lg:text-[60px]">Sua equipe trabalha. O Ponto Flow organiza <span className="text-emerald-300">o restante.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">Registre a jornada, acompanhe a equipe e resolva ajustes em um só lugar. Menos controles manuais, mais clareza para funcionários e gestão.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/orcamento" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-300">Solicitar orçamento <ArrowRight size={17} /></Link>
              <a href="#funcionalidades" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/5">Ver funcionalidades <ArrowDown size={16} /></a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-slate-300"><span className="flex items-center gap-2"><Check size={15} className="text-emerald-300" /> Acesso por perfil</span><span className="flex items-center gap-2"><Check size={15} className="text-emerald-300" /> Histórico de alterações</span><span className="flex items-center gap-2"><Check size={15} className="text-emerald-300" /> Visão da equipe</span></div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px] lg:mr-0">
            <div className="absolute -inset-6 rounded-[34px] bg-emerald-400/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#f8fafc] p-3 shadow-2xl shadow-black/40 sm:rounded-[22px] sm:p-4">
              <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 shadow-sm"><div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-emerald-100 text-xs font-black text-emerald-800">PF</span><div><p className="text-xs font-extrabold text-slate-900">Visão da equipe</p><p className="text-[10px] text-slate-500">Acompanhamento do dia</p></div></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">● Operação ativa</span></div>
              <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
                {[{ label: "Ativos", value: "24", icon: Users, tint: "bg-sky-50 text-sky-700" }, { label: "Presentes", value: "19", icon: BadgeCheck, tint: "bg-emerald-50 text-emerald-700" }, { label: "Pendências", value: "03", icon: Clock3, tint: "bg-amber-50 text-amber-700" }].map((card) => <div key={card.label} className="rounded-xl bg-white p-3 shadow-sm sm:p-4"><div className={`mb-3 grid size-8 place-items-center rounded-lg ${card.tint}`}><card.icon size={16} /></div><p className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{card.value}</p><p className="mt-0.5 text-[10px] font-medium text-slate-500 sm:text-xs">{card.label}</p></div>)}
              </div>
              <div className="mt-3 rounded-xl bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-center justify-between"><div><p className="text-xs font-extrabold text-slate-900">Acompanhamento de hoje</p><p className="mt-1 text-[10px] text-slate-500">Situação dos registros da equipe</p></div><span className="text-[10px] font-bold text-emerald-700">Ver painel <ChevronRight size={13} className="inline" /></span></div>
                <div className="mt-4 space-y-3">
                  {[{ name: "Registros concluídos", count: "19 de 24", pct: "79%", color: "bg-emerald-500" }, { name: "Em andamento", count: "3 funcionários", pct: "13%", color: "bg-sky-500" }, { name: "Precisam de atenção", count: "2 pendências", pct: "8%", color: "bg-amber-400" }].map((row) => <div key={row.name}><div className="mb-1.5 flex justify-between gap-2 text-[10px]"><span className="font-semibold text-slate-600">{row.name}</span><span className="text-slate-500">{row.count}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${row.color}`} style={{ width: row.pct }} /></div></div>)}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/80 p-3"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-700"><Clock3 size={16} /></span><div className="min-w-0 flex-1"><p className="text-[10px] font-extrabold text-slate-800">Solicitações para revisar</p><p className="mt-0.5 text-[10px] text-slate-500">Acompanhe ajustes aguardando decisão</p></div><span className="rounded-full bg-amber-200 px-2 py-1 text-[10px] font-extrabold text-amber-900">03</span></div>
              <p className="mt-2 text-center text-[9px] text-slate-400">Prévia ilustrativa do painel Ponto Flow</p>
            </div>
          </div>
        </div>
      </section>

      <section id="solucoes" className="scroll-mt-24 bg-slate-50 px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl"><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-emerald-700">Menos improviso na rotina</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Problemas comuns. Respostas organizadas.</h2><p className="mt-4 text-base leading-7 text-slate-600">Quando o controle depende de mensagens e planilhas desconectadas, a equipe perde tempo e a informação se perde. O Ponto Flow organiza esse fluxo.</p></div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">{problems.map(([title, solution], index) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7"><span className="font-mono text-xs font-bold text-emerald-700">0{index + 1} / DESAFIO</span><h3 className="mt-5 text-lg font-extrabold">{title}</h3><div className="my-4 h-px bg-slate-100" /><p className="text-sm leading-6 text-slate-600">{solution}</p></article>)}</div>
        </div>
      </section>

      <section id="funcionalidades" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl"><div className="mx-auto max-w-2xl text-center"><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-emerald-700">Uma rotina mais fluida</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Tudo conectado à jornada da equipe</h2><p className="mt-4 text-base leading-7 text-slate-600">Ferramentas para registrar, acompanhar e revisar o ponto com transparência para todos os perfis.</p></div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map(({ icon: Icon, title, text }) => <article key={title} className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-slate-900/5"><span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-500 group-hover:text-white"><Icon size={20} /></span><h3 className="mt-5 text-base font-extrabold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p></article>)}</div>
        </div>
      </section>

      <section id="como-funciona" className="scroll-mt-24 bg-[#0d1728] px-5 py-20 text-white sm:px-8 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center"><div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-emerald-300">Do cadastro ao acompanhamento</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Comece com a sua empresa. Evolua no seu ritmo.</h2><p className="mt-4 max-w-lg text-sm leading-7 text-slate-300">Cadastre a empresa e o primeiro administrador. Depois, configure a equipe, as jornadas e os perfis de acesso.</p><Link to="/cadastro" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3.5 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-300">Criar conta da empresa <ArrowRight size={17} /></Link></div>
          <div className="grid gap-3 sm:grid-cols-3">{[{ number: "01", title: "Solicite", text: "Informe o tamanho da equipe e receba uma proposta adequada." }, { number: "02", title: "Configure", text: "Adicione funcionários e organize jornadas e permissões." }, { number: "03", title: "Acompanhe", text: "Use o painel, revise solicitações e consulte relatórios." }].map((step) => <article key={step.number} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"><span className="font-mono text-xs font-bold text-emerald-300">{step.number}</span><h3 className="mt-5 text-base font-extrabold">{step.title}</h3><p className="mt-2 text-sm leading-6 text-slate-300">{step.text}</p></article>)}</div>
        </div>
      </section>

      <footer className="border-t border-slate-200 px-5 py-8 sm:px-8"><div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm sm:flex-row sm:items-center sm:justify-between"><Link to="/" className="font-extrabold">Ponto<span className="text-emerald-600">Flow</span></Link><p className="text-slate-500">Organização e clareza para a gestão de jornada.</p><Link to="/login" className="font-bold text-slate-700 hover:text-emerald-700">Acessar o sistema <ArrowUpRight size={14} className="inline" /></Link></div></footer>
    </main>
  );
}

