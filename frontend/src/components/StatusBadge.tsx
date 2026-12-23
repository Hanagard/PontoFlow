import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  completa: "bg-[#e4e9d3] text-[#39421c] dark:bg-[#2b3018] dark:text-[#c4c98f]",
  incompleta: "bg-[#f0e3c4] text-[#5f4510] dark:bg-[#3a2f15] dark:text-[#e0b96a]",
  falta: "bg-[#f1d6d1] text-[#7a1c16] dark:bg-[#3c1d19] dark:text-[#e7968a]",
  justificada: "bg-[#d9e3e8] text-[#243d4b] dark:bg-[#1e2c34] dark:text-[#9dbccb]",
  folga: "bg-[#e5dfd2] text-[#57503f] dark:bg-[#2a261f] dark:text-[#b3ab97]",
  feriado: "bg-[#e6dcea] text-[#4c2a58] dark:bg-[#2e2034] dark:text-[#c2a3cf]",
  pendente: "bg-[#f0e3c4] text-[#5f4510] dark:bg-[#3a2f15] dark:text-[#e0b96a]",
  aprovada: "bg-[#e4e9d3] text-[#39421c] dark:bg-[#2b3018] dark:text-[#c4c98f]",
  rejeitada: "bg-[#f1d6d1] text-[#7a1c16] dark:bg-[#3c1d19] dark:text-[#e7968a]",
  cancelada: "bg-[#e5dfd2] text-[#57503f] dark:bg-[#2a261f] dark:text-[#b3ab97]",
  trabalhando: "bg-[#e4e9d3] text-[#39421c] dark:bg-[#2b3018] dark:text-[#c4c98f]",
  intervalo: "bg-[#d9e3e8] text-[#243d4b] dark:bg-[#1e2c34] dark:text-[#9dbccb]",
  ausente: "bg-[#f1d6d1] text-[#7a1c16] dark:bg-[#3c1d19] dark:text-[#e7968a]",
  encerrado: "bg-[#e5dfd2] text-[#57503f] dark:bg-[#2a261f] dark:text-[#b3ab97]",
  ativo: "bg-[#e4e9d3] text-[#39421c] dark:bg-[#2b3018] dark:text-[#c4c98f]",
  inativo: "bg-[#e5dfd2] text-[#57503f] dark:bg-[#2a261f] dark:text-[#b3ab97]",
};

const STATUS_LABELS: Record<string, string> = {
  completa: "Completa",
  incompleta: "Incompleta",
  falta: "Falta",
  justificada: "Justificada",
  folga: "Folga",
  feriado: "Feriado",
  pendente: "Pendente",
  aprovada: "Aprovada",
  rejeitada: "Rejeitada",
  cancelada: "Cancelada",
  trabalhando: "Trabalhando",
  intervalo: "Em intervalo",
  ausente: "Ausente",
  encerrado: "Jornada encerrada",
  ativo: "Ativo",
  inativo: "Inativo",
};

export default function StatusBadge({ status, testId }: { status: string; testId?: string }) {
  return (
    <Badge
      variant="secondary"
      data-testid={testId}
      className={cn("border-0 uppercase tracking-wide", STATUS_STYLES[status] ?? STATUS_STYLES.folga)}
    >
      {STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
