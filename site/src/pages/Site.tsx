import { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Building2,
  CalendarClock,
  Check,
  FileCheck2,
  Fingerprint,
  LockKeyhole,
  PiggyBank,
  ShieldCheck,
  Users,
} from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { LogoMark } from "@/components/Logo";
import { cn } from "@/lib/utils";

/** URL do sistema PontoFlow. Mude com VITE_APP_URL se o sistema estiver em outro endereço. */
const APP_URL = (import.meta.env.VITE_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const LOGIN_URL = `${APP_URL}/login`;

const NAV = [
  { href: "#recursos", label: "Recursos" },
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#perfis", label: "Perfis" },
  { href: "#planos", label: "Planos" },
  { href: "#seguranca", label: "Segurança" },
];

const PLANOS = [
  {
    nome: "Economy MEI",
    capacidade: "Até 5 colaboradores",
    texto: "Para microempreendedores individuais e operações pequenas.",
    mensal: "R$ 100,00",
    mediaAnual: "R$ 95,00",
    totalAnual: "R$ 1.140,00",
    economia: "R$ 60,00",
  },
  {
    nome: "Essencial",
    capacidade: "Até 10 colaboradores",
    texto: "Para pequenas empresas com as funções fundamentais do PontoFlow.",
    mensal: "R$ 149,90",
    mediaAnual: "R$ 142,41",
    totalAnual: "R$ 1.708,86",
    economia: "R$ 89,94",
  },
  {
    nome: "Profissional",
    capacidade: "Até 30 colaboradores",
    texto: "Gestão mais ampla, com acompanhamento e relatórios gerenciais.",
    mensal: "R$ 229,90",
    mediaAnual: "R$ 218,41",
    totalAnual: "R$ 2.620,86",
    economia: "R$ 137,94",
  },
  {
    nome: "Empresarial",
    capacidade: "Até 50 colaboradores",
    texto: "Acesso a todas as funcionalidades da plataforma.",
    mensal: "R$ 349,90",
    mediaAnual: "R$ 332,41",
    totalAnual: "R$ 3.988,86",
    economia: "R$ 209,94",
  },
];

const RECURSOS = [
  {
    icon: Fingerprint,
    title: "Registro em sequência validada",
    text: "Entrada, saída para intervalo, retorno e saída. O servidor confirma cada passo e impede registros duplicados.",
  },
  {
    icon: CalendarClock,
    title: "Espelho de ponto",
    text: "Horas trabalhadas, previstas, atrasos, faltas e saldo do dia em uma tabela clara, com filtro por período.",
  },
  {
    icon: PiggyBank,
    title: "Banco de horas",
    text: "Saldo positivo e negativo acumulado por funcionário, com horas extras e débitos calculados pela jornada.",
  },
  {
    icon: FileCheck2,
    title: "Solicitações de ajuste",
    text: "O funcionário pede a correção com justificativa. O gestor aprova ou rejeita, e o ponto só muda após a aprovação.",
  },
  {
    icon: BarChart3,
    title: "Relatórios e exportação",
    text: "Indicadores do dia, relatórios por equipe e exportação do espelho em CSV, Excel e PDF para o fechamento.",
  },
  {
    icon: ShieldCheck,
    title: "Trilha de auditoria",
    text: "Toda alteração fica registrada com autor, data, IP e valor anterior. Nada é apagado ou editado sem rastro.",
  },
];

const PASSOS = [
  { n: "01", title: "Registre", text: "O funcionário toca em Registrar Ponto. O horário vem do servidor, com fuso da empresa." },
  { n: "02", title: "Acompanhe", text: "O gestor vê quem está presente, em intervalo, ausente ou atrasado, e o saldo de cada um." },
  { n: "03", title: "Decida", text: "Aprove ajustes, exporte o espelho e feche a folha com histórico completo de auditoria." },
];

const PERFIS = [
  {
    icon: Fingerprint,
    role: "Funcionário",
    text: "Uma tela simples para registrar o dia e consultar o próprio espelho.",
    items: ["Botão grande de registro", "Jornada e status do dia", "Espelho e banco de horas", "Pedido de ajuste com justificativa"],
  },
  {
    icon: Users,
    role: "Gestor",
    text: "A visão da equipe em tempo real e as aprovações do dia.",
    items: ["Quadro de presença da equipe", "Aprovação em um clique", "Alertas de faltas e atrasos", "Espelho e relatórios da equipe"],
  },
  {
    icon: Building2,
    role: "Administrador",
    text: "O controle total da empresa, jornadas, acessos e auditoria.",
    items: ["Cadastro de funcionários e jornadas", "Calendário e feriados", "Usuários e permissões", "Auditoria completa"],
  },
];

const SLOTS = [
  { label: "Entrada", time: "08:02" },
  { label: "Saída Int.", time: "12:04" },
  { label: "Retorno", time: "13:01" },
  { label: "Saída", time: "--:--" },
];

function useBelemClock() {
  const [clock, setClock] = useState("");
  useEffect(() => {
    const tick = () =>
      setClock(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "America/Belem" }));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return clock || "--:--:--";
}

function PunchPreview() {
  const clock = useBelemClock();
  return (
    <div className="overflow-hidden rounded-md border border-[#2c2820] bg-[#1b1915] text-[#f1ecdf] shadow-2xl shadow-[#191813]/20">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#f1ecdf]/12 px-6 py-5">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#e8a48b]">Controle de Ponto</p>
          <p className="mt-1.5 font-heading text-xl font-semibold tracking-tight">Olá, Maria Silva</p>
          <p className="mt-0.5 text-sm text-[#f1ecdf]/55">Jornada 08:00 – 18:00 · 1h intervalo</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[34px] leading-none font-medium tracking-tight tabular-nums sm:text-[40px]">{clock}</p>
          <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#f1ecdf]/45">Horário oficial · America/Belem</p>
        </div>
      </div>
      <div className="space-y-5 px-6 py-6">
        <span className="inline-flex items-center gap-2 rounded-sm border border-[#f1ecdf]/15 bg-[#f1ecdf]/5 px-2.5 py-1 text-xs font-semibold">
          <span className="size-1.5 rounded-full bg-[#e8a48b]" aria-hidden="true" />
          Em expediente
        </span>
        <div className="flex min-h-[108px] w-full flex-col items-center justify-center gap-2 rounded-md bg-[#b8431f] px-4 py-5 text-center text-white">
          <Fingerprint className="size-6" aria-hidden="true" />
          <span className="text-xl font-bold tracking-wide">REGISTRAR PONTO</span>
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-white/75">Próximo registro: Saída</span>
        </div>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-[#f1ecdf]/12 bg-[#f1ecdf]/12 sm:grid-cols-4">
          {SLOTS.map((slot) => (
            <div key={slot.label} className={cn("p-3", slot.time !== "--:--" ? "bg-[#2a1d17]" : "bg-[#1b1915]")}>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#f1ecdf]/45">{slot.label}</p>
              <p className={cn("font-mono text-xl font-medium tabular-nums", slot.time !== "--:--" ? "text-[#e8a48b]" : "text-[#f1ecdf]/35")}>{slot.time}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-1 border-t border-[#f1ecdf]/12 pt-4 text-sm text-[#f1ecdf]/60">
          <p>Trabalhado hoje: <span className="font-mono font-semibold text-[#f1ecdf]">03:59</span></p>
          <p>Previsto: <span className="font-mono font-semibold text-[#f1ecdf]">08:00</span></p>
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#b8431f]">{children}</p>;
}

export default function Site() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#topo" className="flex items-center gap-2" aria-label="PontoFlow — início">
            <LogoMark className="h-8 w-auto text-foreground" />
            <span className="font-heading text-[20px] leading-none font-semibold tracking-tight">PontoFlow</span>
          </a>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Navegação do site">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                {item.label}
              </a>
            ))}
          </nav>
          <a href={LOGIN_URL} className={buttonClass({ size: "sm", className: "bg-[#b8431f] text-white hover:bg-[#9a3517]" })} data-testid="site-login-btn">
            Entrar <ArrowRight className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </header>

      {/* Hero */}
      <section id="topo" className="relative overflow-hidden border-b border-border">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.02fr_1fr] lg:py-24">
          <div className="space-y-7">
            <SectionLabel>Controle de ponto eletrônico</SectionLabel>
            <h1 className="font-heading text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl">
              A jornada da sua equipe, registrada com <span className="text-[#b8431f]">precisão</span>.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-muted-foreground">
              O PontoFlow registra entrada, intervalo e saída com o horário oficial do servidor. O espelho de ponto, o
              banco de horas e as aprovações ficam em um só lugar, com dados isolados por empresa.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a href={LOGIN_URL} className={buttonClass({ size: "lg", className: "bg-[#b8431f] text-white hover:bg-[#9a3517]" })} data-testid="site-cta-access">
                Acessar o sistema <ArrowRight className="size-4" aria-hidden="true" />
              </a>
              <a href="#recursos" className={buttonClass({ variant: "outline", size: "lg", className: "border-foreground/40 bg-transparent text-foreground hover:bg-foreground/5" })}>
                Conhecer os recursos
              </a>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-sm text-muted-foreground">
              {["Horário do servidor", "Multiempresa", "Trilha de auditoria"].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="size-4 text-[#7a7235]" aria-hidden="true" /> {item}
                </li>
              ))}
            </ul>
          </div>
          <PunchPreview />
        </div>
      </section>

      {/* Números */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-px overflow-hidden bg-border md:grid-cols-4">
          {[
            { value: "4", label: "registros por jornada" },
            { value: "100%", label: "horários do servidor" },
            { value: "3", label: "perfis de acesso" },
            { value: "∞", label: "empresas isoladas" },
          ].map((stat) => (
            <div key={stat.label} className="bg-card px-6 py-7">
              <p className="font-mono text-3xl font-medium tracking-tight text-[#b8431f]">{stat.value}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Recursos */}
      <section id="recursos" className="scroll-mt-16">
        <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-16 sm:px-6 lg:py-20">
          <div className="max-w-2xl space-y-3">
            <SectionLabel>Recursos</SectionLabel>
            <h2 className="font-heading text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Tudo o que o ponto exige, sem ruído.</h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Cada regra da jornada é validada no servidor. A tela mostra apenas o que o seu perfil precisa ver.
            </p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {RECURSOS.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="bg-card p-6">
                  <div className="mb-4 grid size-10 place-items-center rounded-md bg-[#f3e7e0] text-[#8a3316]">
                    <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <h3 className="font-heading text-lg font-semibold tracking-tight">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="scroll-mt-16 bg-[#1b1915] text-[#f1ecdf]">
        <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-16 sm:px-6 lg:py-20">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#e8a48b]">Como funciona</p>
            <h2 className="font-heading text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Do registro ao fechamento em três passos.</h2>
          </div>
          <div className="grid gap-px overflow-hidden rounded-md border border-[#f1ecdf]/12 bg-[#f1ecdf]/12 md:grid-cols-3">
            {PASSOS.map((passo) => (
              <div key={passo.n} className="space-y-3 bg-[#1b1915] p-7">
                <p className="font-mono text-sm font-medium tracking-[0.12em] text-[#e8a48b]">{passo.n}</p>
                <h3 className="font-heading text-2xl font-semibold tracking-tight">{passo.title}</h3>
                <p className="text-sm leading-relaxed text-[#f1ecdf]/65">{passo.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Perfis */}
      <section id="perfis" className="scroll-mt-16">
        <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-16 sm:px-6 lg:py-20">
          <div className="max-w-2xl space-y-3">
            <SectionLabel>Perfis</SectionLabel>
            <h2 className="font-heading text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Cada pessoa vê o que importa.</h2>
            <p className="text-base leading-relaxed text-muted-foreground">As permissões são validadas no servidor, em cada pedido.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {PERFIS.map((perfil) => {
              const Icon = perfil.icon;
              return (
                <article key={perfil.role} className="flex flex-col rounded-md border border-border bg-card p-6">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-md bg-[#e9e3d6] text-foreground">
                      <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-xl font-semibold tracking-tight">{perfil.role}</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">{perfil.text}</p>
                  <ul className="mt-5 space-y-2 border-t border-border pt-5 text-sm">
                    {perfil.items.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 size-4 shrink-0 text-[#7a7235]" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Planos e valores */}
      <section id="planos" className="scroll-mt-16 border-t border-border">
        <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-16 sm:px-6 lg:py-20">
          <div className="max-w-2xl space-y-3">
            <SectionLabel>Planos e valores</SectionLabel>
            <h2 className="font-heading text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Planos para cada tamanho de equipe.</h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Planos mensais e anuais. A contratação anual tem 5% de desconto sobre 12 mensalidades, pago antecipadamente.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PLANOS.map((plano) => (
              <article key={plano.nome} className="flex flex-col rounded-md border border-border bg-card p-6">
                <h3 className="font-heading text-xl font-semibold tracking-tight">{plano.nome}</h3>
                <p className="mt-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{plano.capacidade}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{plano.texto}</p>
                <div className="mt-5 border-t border-border pt-5">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Mensal</p>
                  <p className="mt-1 font-heading text-2xl font-semibold tracking-tight text-[#b8431f]">
                    {plano.mensal} <span className="font-sans text-xs font-medium text-muted-foreground">/ mês</span>
                  </p>
                </div>
                <dl className="mt-4 space-y-3 border-t border-border pt-4 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Média mensal no anual</dt>
                    <dd className="font-mono font-semibold tabular-nums">{plano.mediaAnual}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Total anual (-5%)</dt>
                    <dd className="font-mono font-semibold tabular-nums">{plano.totalAnual}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Economia no anual</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#7a7235]">{plano.economia}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
          <div className="grid gap-5 rounded-md bg-[#1b1915] px-7 py-7 text-[#f1ecdf] md:grid-cols-3">
            <div>
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#e8a48b]">Como funciona o anual</p>
              <p className="mt-2 text-sm leading-relaxed text-[#f1ecdf]/70">
                O total anual é pago antecipadamente. A média mensal é só uma referência de comparação, não um parcelamento.
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#e8a48b]">Suporte incluído</p>
              <p className="mt-2 text-sm leading-relaxed text-[#f1ecdf]/70">
                A contratação anual de qualquer plano inclui 12 meses de suporte técnico. Novas funcionalidades e integrações são orçadas à parte.
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#e8a48b]">Plano Vitalício</p>
              <p className="mt-2 text-sm leading-relaxed text-[#f1ecdf]/70">
                Sob orçamento. A modalidade é negociada caso a caso, com proposta comercial e contrato próprios.
              </p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            * Os limites de colaboradores são referências preliminares e devem ser confirmados no contrato. A mensalidade é cobrada mês a
            mês. O desconto de 5% vale só para a contratação anual antecipada. Implantação, treinamento, personalizações e integrações podem
            ter orçamento próprio.
          </p>
        </div>
      </section>

      {/* Segurança */}
      <section id="seguranca" className="scroll-mt-16 border-y border-border bg-card">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-20">
          <div className="space-y-3">
            <SectionLabel>Segurança</SectionLabel>
            <h2 className="font-heading text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">O ponto não muda sem rastro.</h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              O PontoFlow foi construído para auditoria. Cada registro é imutável sem aprovação, e toda alteração guarda o
              valor anterior.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: ShieldCheck, title: "Autorização no servidor", text: "Cada rota confere o perfil e a empresa da sessão." },
              { icon: LockKeyhole, title: "Sessão em cookie httpOnly", text: "Senhas só como hash bcrypt. Nenhum token no navegador." },
              { icon: BellRing, title: "Alertas de jornada", text: "Faltas, atrasos e pendências aparecem para a gestão." },
              { icon: FileCheck2, title: "Auditoria append-only", text: "Registro de autor, IP, data e valores antes e depois." },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="rounded-md border border-border bg-background p-5">
                  <Icon className="mb-3 size-5 text-[#b8431f]" strokeWidth={1.75} aria-hidden="true" />
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Chamada final */}
      <section className="bg-background">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="flex flex-col items-start justify-between gap-6 rounded-md bg-[#b8431f] px-8 py-10 text-white sm:flex-row sm:items-center">
            <div className="space-y-2">
              <h2 className="font-heading text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">Pronto para registrar a jornada?</h2>
              <p className="text-sm text-white/80">Entre com suas credenciais corporativas e comece pelo seu painel.</p>
            </div>
            <a href={LOGIN_URL} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-md bg-[#191813] px-5 text-sm font-semibold text-[#fbf9f3] transition-colors hover:bg-[#2a261f]" data-testid="site-cta-footer">
              Entrar no PontoFlow <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="border-t border-border bg-[#e9e3d6]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <LogoMark className="h-7 w-auto text-foreground" />
            <span className="font-heading text-lg leading-none font-semibold tracking-tight">PontoFlow</span>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground" aria-label="Links do rodapé">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} className="transition-colors hover:text-foreground">{item.label}</a>
            ))}
            <a href={LOGIN_URL} className="font-medium text-foreground transition-colors hover:text-[#b8431f]">Acessar</a>
          </nav>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Controle de ponto e jornada · Brasil</p>
        </div>
      </footer>
    </div>
  );
}
