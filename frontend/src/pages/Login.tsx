import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Clock, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { apiPost } from "@/lib/api";
import type { Me } from "@/lib/types";
import { beginSession } from "@/lib/session";
import { homeFor } from "@/hooks/useMe";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage } from "@/components/States";
import { LogoMark } from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";

const DEMO = [
  { label: "Administrador", email: "admin@pontoflow.com.br", testId: "quick-login-admin-btn" },
  { label: "Gestor", email: "gestor@pontoflow.com.br", testId: "quick-login-gestor-btn" },
  { label: "Funcionário", email: "maria.silva@pontoflow.com.br", testId: "quick-login-funcionario-btn" },
];
const DEMO_PASSWORD = "Ponto@2026";
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [clock, setClock] = useState("");

  useEffect(() => {
    const tick = () =>
      setClock(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Belem" }));
    tick();
    const id = window.setInterval(tick, 10_000);
    return () => window.clearInterval(id);
  }, []);

  const login = useMutation({
    mutationFn: (creds: { email: string; password: string }) => apiPost<Me>("/auth/login", creds),
    onSuccess: async (me) => {
      await beginSession();
      navigate(homeFor(me.role), { replace: true });
    },
    onError: (error) => setFormError(errorMessage(error, "Não foi possível entrar. Tente novamente.")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    login.mutate({ email: email.trim(), password });
  };

  const quickLogin = (demoEmail: string) => {
    setFormError(null);
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    login.mutate({ email: demoEmail, password: DEMO_PASSWORD });
  };

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Painel institucional */}
      <aside className="relative flex flex-col justify-between overflow-hidden border-b border-border bg-[#1b1915] p-8 text-[#f1ecdf] lg:border-b-0 lg:p-12">
        <div className="flex items-center gap-2.5">
          <LogoMark className="h-9 w-auto text-[#f1ecdf]" />
          <span className="font-heading text-[21px] leading-none font-semibold tracking-tight">PontoFlow</span>
        </div>
        <div className="my-10 max-w-lg space-y-6 lg:my-0">
          <div className="flex items-baseline gap-4 border-b border-[#f1ecdf]/15 pb-4">
            <p className="font-mono text-5xl font-medium tracking-tight text-[#e8a48b] tabular-nums" data-testid="login-clock">
              {clock || "--:--"}
            </p>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f1ecdf]/45">Horário de Belém</span>
          </div>
          <h2 className="font-heading text-3xl leading-[1.15] font-semibold tracking-tight sm:text-[40px]">
            Controle de jornada com horário oficial do servidor.
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-[#f1ecdf]/65">
            Registro de entrada, intervalo e saída em sequência validada, espelho de ponto, solicitações de ajuste com
            aprovação e trilha de auditoria completa — por empresa, com dados isolados.
          </p>
          <ul className="grid gap-2 text-sm text-[#f1ecdf]/80">
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="size-4 text-[#e8a48b]" aria-hidden="true" /> Permissões validadas no servidor
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="size-4 text-[#e8a48b]" aria-hidden="true" /> Fuso da empresa: America/Belem
            </li>
            <li className="flex items-center gap-2.5">
              <LockKeyhole className="size-4 text-[#e8a48b]" aria-hidden="true" /> Sessão em cookie httpOnly
            </li>
          </ul>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f1ecdf]/40">Jornada registrada conforme a configuração da empresa.</p>
      </aside>

      {/* Formulário */}
      <main className="relative flex items-center justify-center bg-background p-6 sm:p-10">
        <ThemeToggle className="absolute right-4 top-4 text-muted-foreground" />
        <div className="w-full max-w-sm space-y-7">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" data-testid="login-back-site">
            <ArrowLeft className="size-4" aria-hidden="true" /> Conheça o PontoFlow
          </Link>
          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Acesso restrito</p>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">Acessar o sistema</h1>
            <p className="text-sm text-muted-foreground">Informe suas credenciais corporativas.</p>
          </div>

          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="nome@empresa.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="login-email-input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="login-password-input"
              />
            </div>

            {formError ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert" data-testid="login-error">
                {formError}
              </p>
            ) : null}

            <Button type="submit" className="w-full" size="lg" disabled={login.isPending} data-testid="login-submit-button">
              {login.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Entrar
            </Button>
          </form>

          {DEMO_MODE ? (
          <div className="space-y-2.5 rounded-md border border-dashed border-border bg-card p-4">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Acesso de demonstração</p>
            <div className="grid gap-2">
              {DEMO.map((account) => (
                <Button
                  key={account.email}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={login.isPending}
                  onClick={() => quickLogin(account.email)}
                  data-testid={account.testId}
                >
                  Entrar como {account.label}
                </Button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">Senha de todos os perfis de demonstração: {DEMO_PASSWORD}</p>
          </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
