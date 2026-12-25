import { useState, type ComponentProps, type ReactNode } from "react";
import { Plus, Printer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/Logo";
import { cn } from "@/lib/utils";

type Item = { id: string; kind: string; description: string; scope: string; value: string };

const KINDS = [
  "Licença vitalícia",
  "Manutenção anual",
  "Implantação e treinamento",
  "Personalização ou integração",
  "Plano mensal ou anual",
  "Outro serviço",
];

const blankMeta = { number: "", issuedAt: "", validUntil: "", client: "", cnpj: "", contact: "", email: "", phone: "" };
const blankTerms = { payment: "", deadline: "", notes: "" };

function newItem(): Item {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, kind: KINDS[0], description: "", scope: "", value: "" };
}

function parseMoney(text: string): number {
  const clean = text.replace(/[^\d.,-]/g, "").trim();
  if (!clean) return 0;
  const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : 0;
}

const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function formatDate(iso: string): string {
  if (!iso) return "";
  const [year, month, day] = iso.split("-");
  return year && month && day ? `${day}/${month}/${year}` : iso;
}

function LineInput({ className, ...rest }: ComponentProps<"input">) {
  return <input {...rest} className={cn("w-full border-b border-input bg-transparent px-0 py-0.5 text-[13px] text-foreground outline-none placeholder:text-muted-foreground/55 focus:border-[#b8431f]", className)} />;
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return <div className={cn("min-w-0", className)}>
    <p className="font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
    <div className="mt-0.5">{children}</div>
  </div>;
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 border-b border-border pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#b8431f]">{children}</h2>;
}

export default function FormularioOrcamento() {
  const [meta, setMeta] = useState(blankMeta);
  const [items, setItems] = useState<Item[]>([newItem()]);
  const [terms, setTerms] = useState(blankTerms);
  const [signature, setSignature] = useState({ placeDate: "", name: "" });

  const total = items.reduce((sum, item) => sum + parseMoney(item.value), 0);

  const setMetaField = (field: keyof typeof blankMeta, value: string) => setMeta((m) => ({ ...m, [field]: value }));
  const setTermField = (field: keyof typeof blankTerms, value: string) => setTerms((t) => ({ ...t, [field]: value }));
  const setItemField = (id: string, field: keyof Omit<Item, "id">, value: string) =>
    setItems((list) => list.map((item) => (item.id === id ? { ...item, [field]: value } : item)));

  const clearForm = () => {
    if (!window.confirm("Limpar todos os campos do orçamento?")) return;
    setMeta(blankMeta);
    setItems([newItem()]);
    setTerms(blankTerms);
    setSignature({ placeDate: "", name: "" });
  };

  const dateInputs = (value: string, onChange: (value: string) => void) =>
    <><LineInput type="date" value={value} onChange={(e) => onChange(e.target.value)} className="print:hidden" /><span className="hidden border-b border-input py-0.5 text-[13px] print:inline-block print:w-full">{formatDate(value) || "\u00a0"}</span></>;

  return <div className="min-w-0">
    <div className="nao-imprimir mb-4 flex flex-wrap items-center justify-end gap-2">
      <Button variant="outline" size="sm" onClick={clearForm}>Limpar</Button>
      <Button size="sm" onClick={() => window.print()}><Printer className="size-4" /> Imprimir orçamento</Button>
    </div>

    <div id="orcamento-impressao" className="rounded-md border border-border bg-card p-5 text-foreground sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#b8431f] pb-4">
        <div className="flex items-center gap-3">
          <LogoMark className="h-12 w-auto text-foreground" />
          <div>
            <p className="font-heading text-2xl leading-none font-semibold tracking-tight">PontoFlow</p>
            <p className="mt-1.5 text-xs text-muted-foreground">Controle de ponto e jornada</p>
          </div>
        </div>
        <div className="w-full max-w-64 space-y-2">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#b8431f]">Orçamento</p>
          <Field label="Número"><LineInput value={meta.number} onChange={(e) => setMetaField("number", e.target.value)} placeholder="0001" /></Field>
          <Field label="Data de emissão">{dateInputs(meta.issuedAt, (v) => setMetaField("issuedAt", v))}</Field>
          <Field label="Válido até">{dateInputs(meta.validUntil, (v) => setMetaField("validUntil", v))}</Field>
        </div>
      </header>

      <section className="mt-5">
        <SectionTitle>Cliente</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Razão social"><LineInput value={meta.client} onChange={(e) => setMetaField("client", e.target.value)} placeholder="Nome da empresa" /></Field>
          <Field label="CNPJ"><LineInput value={meta.cnpj} onChange={(e) => setMetaField("cnpj", e.target.value)} placeholder="00.000.000/0000-00" /></Field>
          <Field label="Responsável"><LineInput value={meta.contact} onChange={(e) => setMetaField("contact", e.target.value)} placeholder="Nome do contato" /></Field>
          <Field label="E-mail"><LineInput type="email" value={meta.email} onChange={(e) => setMetaField("email", e.target.value)} placeholder="contato@empresa.com.br" /></Field>
          <Field label="Telefone"><LineInput value={meta.phone} onChange={(e) => setMetaField("phone", e.target.value)} placeholder="(00) 00000-0000" /></Field>
        </div>
      </section>

      <section className="mt-5">
        <SectionTitle>Itens do orçamento</SectionTitle>
        <div className="hidden border-b border-border pb-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground sm:grid sm:grid-cols-[160px_minmax(0,1fr)_110px_28px] sm:gap-2">
          <span>Tipo</span><span>Descrição e escopo incluído</span><span className="text-right">Valor (R$)</span><span />
        </div>
        <div className="divide-y divide-border border-b border-border">
          {items.map((item, index) => <div key={item.id} className="flex items-start gap-2 py-2.5">
            <div className="grid flex-1 gap-2 sm:grid-cols-[160px_minmax(0,1fr)_110px]">
              <select value={item.kind} onChange={(e) => setItemField(item.id, "kind", e.target.value)} aria-label={`Tipo do item ${index + 1}`} className="w-full appearance-none border-b border-input bg-transparent px-0 py-0.5 text-[13px] text-foreground outline-none focus:border-[#b8431f]">
                {KINDS.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
              </select>
              <div className="space-y-1.5">
                <LineInput value={item.description} onChange={(e) => setItemField(item.id, "description", e.target.value)} aria-label={`Descrição do item ${index + 1}`} placeholder="Descrição do item" />
                <LineInput value={item.scope} onChange={(e) => setItemField(item.id, "scope", e.target.value)} aria-label={`Escopo do item ${index + 1}`} placeholder="Escopo incluído (atualizações, suporte, hospedagem…)" className="text-xs" />
              </div>
              <LineInput value={item.value} onChange={(e) => setItemField(item.id, "value", e.target.value)} aria-label={`Valor do item ${index + 1}`} placeholder="0,00" inputMode="decimal" className="text-right font-mono" />
            </div>
            <button type="button" onClick={() => setItems((list) => list.filter((i) => i.id !== item.id))} disabled={items.length === 1} aria-label={`Remover item ${index + 1}`} className="nao-imprimir mt-0.5 rounded-sm p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"><Trash2 className="size-4" /></button>
          </div>)}
        </div>
        <div className="nao-imprimir mt-3"><Button variant="outline" size="sm" onClick={() => setItems((list) => [...list, newItem()])}><Plus className="size-4" /> Adicionar item</Button></div>
        <div className="mt-3 flex justify-end border-t-2 border-[#b8431f] pt-2">
          <div className="text-right">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">Total do orçamento</p>
            <p className="font-mono text-xl font-semibold">{money(total)}</p>
          </div>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">No plano Vitalício, a licença e a manutenção anual são cobradas separadamente. A manutenção anual pode ser cobrada todo ano, com valor definido em orçamento, conforme o escopo indicado no item.</p>
      </section>

      <section className="mt-5">
        <SectionTitle>Condições</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Forma de pagamento"><LineInput value={terms.payment} onChange={(e) => setTermField("payment", e.target.value)} placeholder="PIX, transferência, boleto…" /></Field>
          <Field label="Prazo e vigência"><LineInput value={terms.deadline} onChange={(e) => setTermField("deadline", e.target.value)} placeholder="Ex.: após a aprovação do orçamento" /></Field>
          <Field label="Observações" className="sm:col-span-2">
            <textarea rows={3} value={terms.notes} onChange={(e) => setTermField("notes", e.target.value)} aria-label="Observações" placeholder="Condições, parcelas, itens não incluídos, escopo do suporte…" className="w-full resize-y border-b border-input bg-transparent px-0 py-0.5 text-[13px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/55 focus:border-[#b8431f]" />
          </Field>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">Serviços não incluídos neste orçamento (implantação, treinamento, personalizações, integrações, migrações extraordinárias e hospedagem fora do acordado) podem ser orçados à parte.</p>
      </section>

      <section className="mt-5">
        <SectionTitle>Aceite do cliente</SectionTitle>
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">Ao assinar, o cliente aceita os itens e as condições deste orçamento. A contratação está sujeita aos termos de uso, à política de privacidade e ao contrato de licenciamento do PontoFlow.</p>
        <div className="mt-5 grid gap-6 sm:grid-cols-2">
          <div>
            <Field label="Local e data"><LineInput value={signature.placeDate} onChange={(e) => setSignature({ ...signature, placeDate: e.target.value })} placeholder="Cidade, data" /></Field>
            <div className="mt-10 border-t border-foreground/60 pt-1 text-[11px] text-muted-foreground">PontoFlow — responsável</div>
          </div>
          <div>
            <Field label="Nome e cargo"><LineInput value={signature.name} onChange={(e) => setSignature({ ...signature, name: e.target.value })} placeholder="Nome e cargo do responsável" /></Field>
            <div className="mt-10 border-t border-foreground/60 pt-1 text-[11px] text-muted-foreground">Cliente — responsável</div>
          </div>
        </div>
      </section>

      <footer className="mt-6 flex flex-wrap justify-between gap-2 border-t border-border pt-3 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
        <span>PontoFlow · Controle de ponto e jornada</span>
        <span>hanagard.github.io/pontoflowsite</span>
      </footer>
    </div>
  </div>;
}
