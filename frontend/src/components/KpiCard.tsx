import { cn } from "@/lib/utils";

const TONE_BAR: Record<string, string> = {
  neutral: "bg-foreground/70",
  good: "bg-[#6f7a35]",
  warn: "bg-[#b8862b]",
  bad: "bg-[#b3261e]",
  info: "bg-[#3f5b6b]",
};

const TONE_TEXT: Record<string, string> = {
  neutral: "text-foreground",
  good: "text-[#55601f] dark:text-[#b3aa5c]",
  warn: "text-[#8a6214] dark:text-[#d9a441]",
  bad: "text-destructive",
  info: "text-[#3f5b6b] dark:text-[#7fa2b8]",
};

export default function KpiCard({
  label,
  value,
  hint,
  tone = "neutral",
  testId,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "neutral" | "good" | "warn" | "bad" | "info";
  testId?: string;
}) {
  return (
    <div className="flex overflow-hidden rounded-md border border-border bg-card">
      <span className={cn("w-1 shrink-0", TONE_BAR[tone])} aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1 px-3.5 py-3">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        <p className={cn("font-mono text-[26px] leading-none font-semibold tracking-tight", TONE_TEXT[tone])} data-testid={testId}>
          {value}
        </p>
        {hint ? <p className="truncate text-xs text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  );
}
