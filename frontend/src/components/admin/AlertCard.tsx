import { Link } from "react-router-dom";
import type { Alert } from "@/lib/types";
import { AlertTriangle, BellRing, CheckCircle2, Clock3, FileClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ICONS: Record<Alert["kind"], typeof BellRing> = {
  saida_nao_registrada: AlertTriangle,
  sem_registro: BellRing,
  intervalo_aberto: Clock3,
  jornada_incompleta: Clock3,
  solicitacao_pendente: FileClock,
};

const SEVERITY: Record<Alert["severity"], { label: string; cls: string; dot: string }> = {
  alta: {
    label: "Alta",
    cls: "border-[#d9a79b] bg-[#f7e6e1] dark:border-[#5a2a22] dark:bg-[#2e1714]",
    dot: "bg-[#b3261e]",
  },
  media: {
    label: "Média",
    cls: "border-[#dcc58f] bg-[#f5ecd8] dark:border-[#5a4a22] dark:bg-[#2c2414]",
    dot: "bg-[#b8862b]",
  },
  baixa: {
    label: "Baixa",
    cls: "border-border bg-card",
    dot: "bg-[#a39a86]",
  },
};

/** Uma pendência do dia. O alerta desaparece sozinho quando o ponto que falta é registrado. */
export default function AlertCard({ alert }: { alert: Alert }) {
  const Icon = ICONS[alert.kind];
  const tone = SEVERITY[alert.severity];
  const isRequest = alert.kind === "solicitacao_pendente";

  return (
    <div className={cn("rounded-md border p-4", tone.cls)} data-testid="alert-card">
      <div className="flex items-start gap-3">
        <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-md text-white", tone.dot)} aria-hidden="true">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold" data-testid="alert-card-title">
              {alert.title}
            </p>
            <Badge variant="outline" className="text-[11px] font-bold" data-testid="alert-card-severity">
              {tone.label}
            </Badge>
          </div>
          <p className="text-sm font-semibold text-foreground/90" data-testid="alert-card-employee">
            {alert.employee_name}
            {alert.department ? <span className="ml-1 font-normal text-muted-foreground">· {alert.department}</span> : null}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground" data-testid="alert-card-detail">
            {alert.detail}
          </p>
        </div>
      </div>
      <Link
        to={isRequest ? "/aprovacoes" : `/espelho?employee_id=${alert.employee_id}`}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-3 w-full")}
        data-testid="alert-card-action"
      >
        {isRequest ? "Decidir" : "Ver espelho"}
      </Link>
    </div>
  );
}

export function AlertsEmpty() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-[#a9b07a] bg-[#eef0e0]/60 p-10 text-center dark:border-[#3a421c] dark:bg-[#20240f]/40" data-testid="alerts-empty">
      <CheckCircle2 className="size-6 text-[#55601f] dark:text-[#b3aa5c]" aria-hidden="true" />
      <p className="text-sm font-semibold">Nenhuma pendência hoje</p>
      <p className="text-xs text-muted-foreground">Todos os registros do dia estão em ordem.</p>
    </div>
  );
}
