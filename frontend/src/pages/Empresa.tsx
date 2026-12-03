import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, BriefcaseBusiness, Clock3, Users } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/components/layout/AppShell";
import { apiGet, apiPatch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorBlock, LoadingBlock, errorMessage } from "@/components/States";

type CompanyProfile = {
  id: string; name: string; cnpj: string | null; timezone: string; status: string;
  created_at: string | null; employee_count: number; active_employee_count: number;
  plan: null | { id: string; name: string; min_employees: number; max_employees: number | null; monthly_price: number };
};
const zones = ["America/Fortaleza", "America/Sao_Paulo", "America/Belem", "America/Manaus", "America/Rio_Branco", "UTC"];
const money = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

export default function Empresa() {
  const cache = useQueryClient();
  const company = useQuery<CompanyProfile>({ queryKey: ["company-me"], queryFn: () => apiGet("/company/me"), retry: false });
  const save = useMutation({
    mutationFn: (body: { name: string; cnpj: string | null; timezone: string }) => apiPatch<CompanyProfile>("/company/me", body),
    onSuccess: (updated) => {
      cache.setQueryData(["company-me"], updated);
      cache.invalidateQueries({ queryKey: ["me"] });
      toast.success("Dados da empresa atualizados.");
    },
    onError: (error) => toast.error(errorMessage(error, "Não foi possível salvar os dados da empresa.")),
  });
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    save.mutate({
      name: String(data.get("name") || ""),
      cnpj: String(data.get("cnpj") || "").trim() || null,
      timezone: String(data.get("timezone") || "America/Belem"),
    });
  }
  return <AppShell title="Empresa" subtitle="Dados cadastrais e configuração da sua organização">
    {company.isLoading ? <LoadingBlock label="Carregando dados da empresa…" /> : null}
    {company.isError ? <ErrorBlock label="Não foi possível carregar os dados da empresa." /> : null}
    {company.data ? <div className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
      <Card>
        <CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle className="flex items-center gap-2"><Building2 className="size-5 text-primary" /> Cadastro da empresa</CardTitle><CardDescription>Essas informações identificam a organização nos registros e relatórios.</CardDescription></div><Badge variant={company.data.status === "ativa" ? "default" : "secondary"}>{company.data.status}</Badge></div></CardHeader>
        <CardContent><form key={company.data.id} onSubmit={submit} className="space-y-5">
          <div className="space-y-2"><Label htmlFor="company-name">Nome da empresa</Label><Input id="company-name" name="name" defaultValue={company.data.name} minLength={2} maxLength={120} required /></div>
          <div className="space-y-2"><Label htmlFor="company-cnpj">CNPJ <span className="font-normal text-muted-foreground">(opcional)</span></Label><Input id="company-cnpj" name="cnpj" defaultValue={company.data.cnpj ?? ""} maxLength={32} inputMode="numeric" placeholder="00.000.000/0000-00" /><p className="text-xs text-muted-foreground">Informe os 14 dígitos. A pontuação será removida ao salvar.</p></div>
          <div className="space-y-2"><Label htmlFor="company-timezone">Fuso horário</Label><select id="company-timezone" name="timezone" defaultValue={company.data.timezone} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">{!zones.includes(company.data.timezone) ? <option value={company.data.timezone}>{company.data.timezone}</option> : null}{zones.map(zone => <option key={zone} value={zone}>{zone}</option>)}</select></div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"><p className="text-xs text-muted-foreground">Alterações ficam registradas na auditoria.</p><Button type="submit" disabled={save.isPending}>{save.isPending ? "Salvando…" : "Salvar alterações"}</Button></div>
        </form></CardContent>
      </Card>
      <div className="space-y-5">
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><Users className="size-5 text-primary" /> Equipe</CardTitle><CardDescription>Funcionários cadastrados na organização.</CardDescription></CardHeader><CardContent className="grid grid-cols-2 gap-3"><div className="rounded-lg bg-muted/60 p-4"><p className="text-sm text-muted-foreground">Ativos</p><p className="mt-1 text-2xl font-bold">{company.data.active_employee_count}</p></div><div className="rounded-lg bg-muted/60 p-4"><p className="text-sm text-muted-foreground">Total</p><p className="mt-1 text-2xl font-bold">{company.data.employee_count}</p></div></CardContent></Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><BriefcaseBusiness className="size-5 text-primary" /> Plano</CardTitle><CardDescription>Faixa vinculada pelo administrador do Ponto Flow.</CardDescription></CardHeader><CardContent>{company.data.plan ? <div><p className="font-semibold">{company.data.plan.name}</p><p className="mt-1 text-sm text-muted-foreground">{company.data.plan.min_employees}–{company.data.plan.max_employees ?? "∞"} funcionários · {money(company.data.plan.monthly_price)}/mês</p></div> : <p className="text-sm text-muted-foreground">Nenhum plano foi vinculado. Solicite a definição ao suporte do Ponto Flow.</p>}</CardContent></Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><Clock3 className="size-5 text-primary" /> Conta da organização</CardTitle></CardHeader><CardContent className="space-y-2 text-sm"><p><span className="text-muted-foreground">Identificador:</span> <span className="font-mono text-xs">{company.data.id}</span></p>{company.data.created_at ? <p><span className="text-muted-foreground">Criada em:</span> {new Date(company.data.created_at).toLocaleDateString("pt-BR")}</p> : null}<p className="text-xs text-muted-foreground">Para alterar o plano ou status, fale com o suporte.</p></CardContent></Card>
      </div>
    </div> : null}
  </AppShell>;
}
