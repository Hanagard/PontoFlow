import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Clock, LayoutDashboard, Users, CalendarClock, FileCheck2, BarChart3, ShieldCheck, LogOut, Menu, PiggyBank, CalendarDays, BellRing, Building2, UserCog, Tags, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetHeader } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS, isManager, useMe } from "@/hooks/useMe";
import { endSession } from "@/lib/session";
import { apiGet } from "@/lib/api";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/Logo";
import ChangePasswordDialog from "@/components/layout/ChangePasswordDialog";
import ThemeToggle from "@/components/ThemeToggle";
import type { Alerts, Me } from "@/lib/types";

interface NavItem { to: string; label: string; icon: typeof Clock; badge?: "alerts"; }

function navFor(me: Me | undefined): NavItem[] {
  if (!me) return [];
  if (me.role === "funcionario") return [
    { to: "/ponto", label: "Registrar Ponto", icon: Clock },
    { to: "/espelho", label: "Espelho de Ponto", icon: CalendarClock },
    { to: "/banco-de-horas", label: "Banco de Horas", icon: PiggyBank },
    { to: "/solicitacoes", label: "Minhas Solicitações", icon: FileCheck2 },
  ];
  if (me.role === "comercial") return [
    { to: "/comercial", label: "Área comercial", icon: Tags },
    { to: "/administrativo", label: "Área administrativa", icon: BookOpen },
  ];
  if (me.role === "administrativo") return [
    { to: "/administrativo", label: "Área administrativa", icon: BookOpen },
    { to: "/comercial", label: "Área comercial", icon: Tags },
  ];
  if (me.role === "super_admin") return [{ to: "/saas", label: "Visão geral", icon: LayoutDashboard }, { to: "/saas#companies", label: "Empresas", icon: Building2 }, { to: "/saas#employees", label: "Funcionários", icon: Users }, { to: "/saas#plans", label: "Planos", icon: FileCheck2 }, { to: "/equipe", label: "Equipe", icon: UserCog }, { to: "/comercial", label: "Área comercial", icon: Tags }, { to: "/administrativo", label: "Área administrativa", icon: BookOpen }];
  const items: NavItem[] = [
    { to: "/painel", label: "Painel", icon: LayoutDashboard },
    { to: "/alertas", label: "Alertas", icon: BellRing, badge: "alerts" },
    { to: "/funcionarios", label: "Funcionários", icon: Users },
    { to: "/espelho", label: "Espelho de Ponto", icon: CalendarClock },
    { to: "/banco-de-horas", label: "Banco de Horas", icon: PiggyBank },
    { to: "/aprovacoes", label: "Solicitações", icon: FileCheck2 },
    { to: "/relatorios", label: "Relatórios", icon: BarChart3 },
  ];
  if (me.role !== "gestor") { items.push({ to: "/jornadas", label: "Jornadas", icon: Clock }); items.push({ to: "/calendario", label: "Calendário", icon: CalendarDays }); }
  items.push({ to: "/auditoria", label: "Auditoria", icon: ShieldCheck });
  if (me.role === "admin") items.push({ to: "/empresa", label: "Empresa", icon: Building2 });
  return items;
}

function NavLinks({ me, alertCount, onNavigate }: { me: Me | undefined; alertCount: number; onNavigate?: () => void }) {
  const { pathname, hash } = useLocation();
  return <nav className="flex flex-col gap-0.5" aria-label="Menu principal">{navFor(me).map((item) => {
    const active = pathname + hash === item.to || (item.to === "/saas" && pathname === "/saas" && !hash);
    const Icon = item.icon;
    const showBadge = item.badge === "alerts" && alertCount > 0;
    return <Link key={item.to} to={item.to} onClick={onNavigate} data-testid={`nav-${item.to.replace("/", "").replace("#", "-")}`} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-150", active ? "bg-sidebar-accent font-semibold text-sidebar-primary" : "text-sidebar-foreground/75 hover:bg-sidebar-foreground/[0.06] hover:text-sidebar-foreground")}><Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" /><span className="flex-1">{item.label}</span>{showBadge ? <span className="grid min-w-5 place-items-center rounded-sm bg-[#b8431f] px-1 font-mono text-[10px] font-bold text-white" data-testid="nav-alerts-badge" aria-label={`${alertCount} pendências`}>{alertCount}</span> : null}</Link>;
  })}</nav>;
}

function Brand() { return <div className="flex items-center gap-2"><LogoMark className="h-8 w-auto text-sidebar-foreground" /><span className="font-heading text-[19px] leading-none font-semibold tracking-tight text-sidebar-foreground">PontoFlow</span></div>; }

export default function AppShell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle?: string }) {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const { data: alerts } = useQuery<Alerts>({ queryKey: ["alerts"], queryFn: () => apiGet<Alerts>("/alerts"), retry: false, enabled: isManager(me?.role) && me?.role !== "super_admin", refetchInterval: 60_000 });
  const alertCount = alerts?.total ?? 0;
  const logout = async () => { await endSession(); navigate("/login", { replace: true }); };
  return <div className="min-h-svh bg-background lg:flex">
    <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-sidebar-border bg-sidebar px-4 py-6 lg:sticky lg:top-0 lg:flex lg:h-svh lg:overflow-y-auto">
      <div className="space-y-7">
        <Brand />
        <div className="space-y-2">
          <p className="px-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-sidebar-foreground/45">Seções</p>
          <NavLinks me={me} alertCount={alertCount} />
        </div>
      </div>
      <div className="space-y-2.5 border-t border-sidebar-border pt-4">
        <div className="px-1 pb-1">
          <p className="truncate text-sm font-semibold text-sidebar-foreground" data-testid="sidebar-user-name">{me?.name ?? "—"}</p>
          <p className="text-xs text-sidebar-foreground/55">{me ? ROLE_LABELS[me.role] : ""}</p>
        </div>
        <ThemeToggle variant="outline" showLabel className="w-full justify-start border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-foreground/[0.06]" />
        <ChangePasswordDialog triggerClassName="w-full justify-start border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-foreground/[0.06]" />
        <Button variant="outline" size="sm" className="w-full justify-start border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-foreground/[0.06]" onClick={logout} data-testid="logout-btn"><LogOut className="size-4" aria-hidden="true" /> Sair</Button>
      </div>
    </aside>
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-sidebar-border bg-sidebar px-4 py-3 lg:hidden">
        <Brand />
        <div className="flex items-center gap-1">
          <ThemeToggle className="text-sidebar-foreground hover:bg-sidebar-foreground/10" />
          <Sheet>
          <SheetTrigger render={<Button variant="ghost" size="icon" className="relative text-sidebar-foreground hover:bg-sidebar-foreground/10" aria-label="Abrir menu" data-testid="mobile-menu-btn"><Menu className="size-5" aria-hidden="true" />{alertCount > 0 ? <span className="absolute right-1 top-1 size-2 rounded-full bg-[#b8431f]" aria-hidden="true" /> : null}</Button>} />
          <SheetContent side="left" className="w-72 overflow-y-auto border-sidebar-border bg-sidebar p-5">
            <SheetHeader className="p-0"><SheetTitle className="font-heading text-sidebar-foreground">Menu</SheetTitle></SheetHeader>
            <div className="mt-6 space-y-6">
              <NavLinks me={me} alertCount={alertCount} />
              <ThemeToggle variant="outline" showLabel className="w-full justify-start border-sidebar-border bg-transparent text-sidebar-foreground" />
              <ChangePasswordDialog triggerClassName="w-full justify-start border-sidebar-border bg-transparent text-sidebar-foreground" />
              <Button variant="outline" size="sm" className="w-full justify-start border-sidebar-border bg-transparent text-sidebar-foreground" onClick={logout} data-testid="logout-btn-mobile"><LogOut className="size-4" aria-hidden="true" /> Sair</Button>
            </div>
          </SheetContent>
          </Sheet>
        </div>
      </header>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
        <div className="mx-auto w-full max-w-6xl space-y-7">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
            <div className="min-w-0">
              <h1 className="font-heading text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]" data-testid="page-title">{title}</h1>
              {subtitle ? <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{subtitle}</p> : null}
            </div>
            {me ? <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground" data-testid="company-badge">{me.role === "super_admin" ? "Administração Ponto Flow" : me.role === "administrativo" ? "Equipe administrativa" : me.role === "comercial" ? "Equipe comercial" : me.company_name}</Badge> : null}
          </div>
          {children}
        </div>
      </main>
    </div>
  </div>;
}
