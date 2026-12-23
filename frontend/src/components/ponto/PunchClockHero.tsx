import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Fingerprint, Loader2, ShieldCheck } from "lucide-react";
import { apiGet, apiPost } from "@/lib/api";
import type { PunchStatus, TimeRecord } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ErrorBlock, errorMessage } from "@/components/States";

const SLOTS: { type: TimeRecord["type"]; label: string; testId: string }[] = [
  { type: "entrada", label: "Entrada", testId: "timeline-entrada-time" },
  { type: "inicio_intervalo", label: "Saída Int.", testId: "timeline-intervalo-time" },
  { type: "fim_intervalo", label: "Retorno", testId: "timeline-retorno-time" },
  { type: "saida", label: "Saída", testId: "timeline-saida-time" },
];

/** Live clock seeded from the SERVER time and ticked locally — the displayed value is
 *  anchored to the backend, and the punch itself is always timestamped server-side (§9). */
function useServerClock(status: PunchStatus | undefined) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    if (!status) return;
    const serverAtLoad = new Date(status.server_time).getTime();
    const localAtLoad = Date.now();
    const tick = () => setNow(new Date(serverAtLoad + (Date.now() - localAtLoad)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  if (!now || !status) return "--:--:--";
  return now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: status.timezone });
}

export default function PunchClockHero() {
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data, isLoading, isError } = useQuery<PunchStatus>({
    queryKey: ["punch-today"],
    queryFn: () => apiGet<PunchStatus>("/time-records/today"),
    retry: false,
    refetchInterval: 60_000,
  });

  const clock = useServerClock(data);

  const punch = useMutation({
    mutationFn: () => apiPost<TimeRecord>("/time-records", {}),
    onSuccess: (record) => {
      setConfirmOpen(false);
      toast.success(`${record.type_label} registrada às ${record.hhmm}`, {
        description: `Comprovante ${record.id.slice(0, 8).toUpperCase()} — horário oficial do servidor.`,
      });
      queryClient.invalidateQueries({ queryKey: ["punch-today"] });
      queryClient.invalidateQueries({ queryKey: ["timesheet"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      setConfirmOpen(false);
      toast.error(errorMessage(error, "Não foi possível registrar o ponto."));
    },
  });

  const done = !!data && data.next_type === null;
  const byType = new Map((data?.records ?? []).map((r) => [r.type, r]));

  return (
    <section className="space-y-4">
      {/* Hero card renders its static shell even if the fetch fails (§4) */}
      <div className="overflow-hidden rounded-md border border-foreground/80 bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Controle de Ponto</p>
            <p className="mt-1.5 font-heading text-xl font-semibold tracking-tight" data-testid="punch-employee-name">
              Olá, {data?.employee_name ?? "—"}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground" data-testid="punch-schedule-label">
              Jornada {data?.schedule_label ?? "não configurada"}
            </p>
          </div>
          <div className="text-right">
            <p
              className="font-mono text-[40px] leading-none font-medium tracking-tight tabular-nums sm:text-[48px]"
              data-testid="punch-clock-live-time"
              aria-live="off"
            >
              {clock}
            </p>
            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              Horário oficial · {data?.timezone ?? "America/Belem"}
            </p>
          </div>
        </div>

        <div className="space-y-6 px-6 py-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-2.5 py-1 text-xs font-semibold" data-testid="punch-status-badge">
              <span className={done ? "size-1.5 rounded-full bg-muted-foreground" : "size-1.5 rounded-full bg-[#7a7235] dark:bg-[#b3aa5c]"} aria-hidden="true" />
              {data?.status_label ?? "Carregando…"}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" aria-hidden="true" /> Registro validado pelo servidor
            </span>
          </div>

          <Button
            size="lg"
            disabled={isLoading || isError || done || punch.isPending}
            onClick={() => setConfirmOpen(true)}
            data-testid="punch-clock-action-button"
            className={`h-auto min-h-[128px] w-full flex-col gap-2.5 rounded-md bg-[#b8431f] text-lg font-bold text-white hover:bg-[#9a3517] disabled:opacity-60 ${
              done || isLoading || isError ? "" : "animate-punch-pulse"
            }`}
          >
            {punch.isPending ? (
              <Loader2 className="size-7 animate-spin" aria-hidden="true" />
            ) : done ? (
              <CheckCircle2 className="size-7" aria-hidden="true" />
            ) : (
              <Fingerprint className="size-7" aria-hidden="true" />
            )}
            <span className="text-xl tracking-wide sm:text-2xl">{done ? "JORNADA CONCLUÍDA" : "REGISTRAR PONTO"}</span>
            {!done && data?.next_label ? (
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-white/75" data-testid="punch-next-label">
                Próximo registro: {data.next_label}
              </span>
            ) : null}
          </Button>

          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
            {SLOTS.map((slot) => {
              const record = byType.get(slot.type);
              return (
                <div
                  key={slot.type}
                  className={`bg-card p-3 ${record ? "bg-[#f3e7e0] dark:bg-[#2a1d17]" : ""}`}
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{slot.label}</p>
                  <p className={`font-mono text-xl font-medium tabular-nums ${record ? "text-[#8a3316] dark:text-[#e8a48b]" : "text-muted-foreground/60"}`} data-testid={slot.testId}>
                    {record?.hhmm ?? "--:--"}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-1 border-t border-border pt-4 text-sm">
            <p className="text-muted-foreground">
              Trabalhado hoje: <span className="font-mono font-semibold text-foreground" data-testid="punch-worked-today">{data?.worked_hhmm ?? "00:00"}</span>
            </p>
            <p className="text-muted-foreground">
              Previsto: <span className="font-mono font-semibold text-foreground" data-testid="punch-expected-today">{data?.expected_hhmm ?? "00:00"}</span>
            </p>
          </div>
        </div>
      </div>

      {isError ? <ErrorBlock label="Não foi possível carregar sua jornada de hoje. Verifique sua conexão e tente novamente." testId="punch-error-block" /> : null}

      {/* Confirmação para ação crítica (§18) */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent data-testid="punch-confirm-dialog">
          <DialogHeader>
            <DialogTitle>Confirmar registro de {data?.next_label ?? "ponto"}?</DialogTitle>
            <DialogDescription>
              O horário gravado será o horário oficial do servidor no momento da confirmação. Este registro não pode ser
              alterado sem uma solicitação de ajuste aprovada.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" data-testid="punch-confirm-cancel">Cancelar</Button>} />
            <Button
              onClick={() => punch.mutate()}
              disabled={punch.isPending}
              className="bg-[#b8431f] text-white hover:bg-[#9a3517]"
              data-testid="punch-confirm-submit"
            >
              {punch.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Confirmar registro
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
