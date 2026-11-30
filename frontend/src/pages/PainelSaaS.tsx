import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Users, Tags, Search, Plus, Pencil, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPatch, apiPost } from "@/lib/api";
import AppShell from "@/components/layout/AppShell";
import KpiCard from "@/components/KpiCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyBlock, ErrorBlock, LoadingBlock, errorMessage } from "@/components/States";

type Company = { id: string; name: string; cnpj: string | null; timezone: string; status: string; employee_count: number; active_employee_count: number; plan_id: string | null; admin_name: string | null; admin_email: string | null; created_at: string };
type Employee = { id: string; company_id: string; company_name: string; name: string; cpf_masked: string; matricula: string; email: string | null; cargo: string | null; department: string | null; status: string };
type Plan = { id: string; name: string; min_employees: number; max_employees: number | null; monthly_price: number; active: boolean };
type Overview = { companies: number; active_companies: number; employees: number; active_employees: number; plans: number };

const money = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
const query = (path: string, term: string) => path + (term ? `?q=${encodeURIComponent(term)}` : "");
const blankCompany = { name: "", cnpj: "", timezone: "America/Belem" };
const blankPlan = { name: "", min_employees: "0", max_employees: "10", monthly_price: "0", active: true };

export default function PainelSaaS() {
  const cache = useQueryClient();
  const [tab, setTab] = useState(window.location.hash === "#employees" ? "employees" : window.location.hash === "#plans" ? "plans" : "overview");
  const [search, setSearch] = useState("");
  const [companyOpen, setCompanyOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [companyForm, setCompanyForm] = useState(blankCompany);
  const [planForm, setPlanForm] = useState(blankPlan);

  const overview = useQuery<Overview>({ queryKey: ["saas-overview"], queryFn: () => apiGet("/saas/overview"), retry: false });
  const companies = useQuery<Company[]>({ queryKey: ["saas-companies", search], queryFn: () => apiGet(query("/saas/companies", search)), retry: false });
  const employees = useQuery<Employee[]>({ queryKey: ["saas-employees", search], queryFn: () => apiGet(query("/saas/employees", search)), retry: false });
  const plans = useQuery<Plan[]>({ queryKey: ["saas-plans"], queryFn: () => apiGet("/saas/plans"), retry: false });

  const companySave = useMutation({
    mutationFn: () => editingCompany
      ? apiPatch<Company>(`/saas/companies/${editingCompany.id}`, companyForm)
      : apiPost<Company>("/saas/companies", companyForm),
    onSuccess: () => { toast.success(editingCompany ? "Empresa atualizada." : "Empresa cadastrada."); setCompanyOpen(false); cache.invalidateQueries({ queryKey: ["saas"] }); cache.invalidateQueries({ queryKey: ["saas-overview"] }); },
    onError: (e) => toast.error(errorMessage(e, "Não foi possível salvar a empresa.")),
  });
  const companyStatus = useMutation({
    mutationFn: (company: Company) => apiPatch(`/saas/companies/${company.id}`, { status: company.status === "ativa" ? "inativa" : "ativa" }),
    onSuccess: () => { toast.success("Situação da empresa atualizada."); cache.invalidateQueries({ queryKey: ["saas"] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const planSave = useMutation({
    mutationFn: () => {
      const body = { name: planForm.name, min_employees: Number(planForm.min_employees), max_employees: planForm.max_employees === "" ? null : Number(planForm.max_employees), monthly_price: Number(planForm.monthly_price), active: planForm.active };
      return editingPlan ? apiPatch<Plan>(`/saas/plans/${editingPlan.id}`, body) : apiPost<Plan>("/saas/plans", body);
    },
    onSuccess: () => { toast.success(editingPlan ? "Plano atualizado." : "Plano criado."); setPlanOpen(false); cache.invalidateQueries({ queryKey: ["saas-plans"] }); cache.invalidateQueries({ queryKey: ["saas-overview"] }); },
    onError: (e) => toast.error(errorMessage(e, "Não foi possível salvar o plano.")),
  });
  const assignPlan = useMutation({
    mutationFn: ({ company, planId }: { company: Company; planId: string }) => apiPatch(`/saas/companies/${company.id}`, { plan_id: planId || null }),
    onSuccess: () => { toast.success("Plano da empresa atualizado."); cache.invalidateQueries({ queryKey: ["saas-companies"] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const openCompany = (company?: Company) => { setEditingCompany(company ?? null); setCompanyForm(company ? { name: company.name, cnpj: company.cnpj ?? "", timezone: company.timezone } : blankCompany); setCompanyOpen(true); };
  const openPlan = (plan?: Plan) => { setEditingPlan(plan ?? null); setPlanForm(plan ? { name: plan.name, min_employees: String(plan.min_employees), max_employees: plan.max_employees === null ? "" : String(plan.max_employees), monthly_price: String(plan.monthly_price), active: plan.active } : blankPlan); setPlanOpen(true); };

  return (
    <AppShell title="Visão geral" subtitle="Gestão SaaS · empresas, colaboradores e planos do Ponto Flow">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-gradient-to-r from-[#0f172a] to-[#153b34] p-5 text-white sm:p-7">
          <div className="space-y-1"><div className="flex items-center gap-2 text-emerald-300"><ShieldCheck className="size-4" /><span className="text-xs font-bold uppercase tracking-[.18em]">Central SaaS</span></div><h2 className="text-xl font-bold sm:text-2xl">Ponto Flow em um só lugar</h2><p className="max-w-xl text-sm text-slate-300">Acompanhe empresas, cadastre equipes e configure preços por faixa de funcionários.</p></div>
          <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3"><p className="text-xs text-slate-300">Faixa inicial configurável</p><p className="mt-1 font-semibold">0 a 10 funcionários</p></div>
        </div>

        {overview.isError ? <ErrorBlock label="Não foi possível carregar a visão geral SaaS." /> : null}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard label="Empresas" value={overview.data?.companies ?? "—"} hint={`${overview.data?.active_companies ?? 0} ativas`} />
          <KpiCard label="Funcionários" value={overview.data?.employees ?? "—"} hint={`${overview.data?.active_employees ?? 0} ativos`} tone="good" />
          <KpiCard label="Planos" value={overview.data?.plans ?? "—"} hint="Faixas de cobrança cadastradas" tone="info" />
          <KpiCard label="Empresas sem plano" value={(companies.data ?? []).filter((c) => !c.plan_id).length} hint="Atribua um plano na lista de empresas" tone="warn" />
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full justify-start sm:w-fit">
            <TabsTrigger value="overview"><Building2 className="size-4" /> Empresas</TabsTrigger>
            <TabsTrigger value="employees"><Users className="size-4" /> Funcionários</TabsTrigger>
            <TabsTrigger value="plans"><Tags className="size-4" /> Planos</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" id="companies" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h3 className="text-lg font-bold">Empresas cadastradas</h3><p className="text-sm text-muted-foreground">Visão consolidada de cada cliente do Ponto Flow.</p></div>
              <div className="flex gap-2"><div className="relative"><Search className="absolute left-2.5 top-2 size-4 text-muted-foreground" /><Input className="w-56 pl-8" placeholder="Buscar empresa" value={search} onChange={(e) => setSearch(e.target.value)} /></div><Button onClick={() => openCompany()}><Plus /> Nova empresa</Button></div>
            </div>
            {companies.isLoading ? <LoadingBlock label="Carregando empresas…" /> : companies.isError ? <ErrorBlock label="Não foi possível carregar as empresas." /> : !companies.data?.length ? <EmptyBlock label="Nenhuma empresa cadastrada" hint="Cadastre a primeira empresa para começar." /> : (
              <Card className="p-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Empresa</TableHead><TableHead>Responsável</TableHead><TableHead>Funcionários</TableHead><TableHead>Plano</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader><TableBody>
                {companies.data.map((company) => <TableRow key={company.id}><TableCell><div className="font-semibold">{company.name}</div><div className="text-xs text-muted-foreground">{company.cnpj || "CNPJ não informado"}</div></TableCell><TableCell><div>{company.admin_name || "—"}</div><div className="text-xs text-muted-foreground">{company.admin_email || "—"}</div></TableCell><TableCell><span className="font-mono font-semibold">{company.active_employee_count}</span><span className="text-muted-foreground"> / {company.employee_count}</span></TableCell><TableCell><Select value={company.plan_id ?? "none"} onValueChange={(v) => assignPlan.mutate({ company, planId: v === "none" ? "" : v })}><SelectTrigger className="w-40"><SelectValue>{company.plan_id ? plans.data?.find((p) => p.id === company.plan_id)?.name ?? "Plano atribuído" : "Sem plano"}</SelectValue></SelectTrigger><SelectContent><SelectItem value="none">Sem plano</SelectItem>{plans.data?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></TableCell><TableCell><Badge variant={company.status === "ativa" ? "secondary" : "outline"}>{company.status === "ativa" ? "Ativa" : "Inativa"}</Badge></TableCell><TableCell><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => openCompany(company)} aria-label={`Editar ${company.name}`}><Pencil /></Button><Button size="sm" variant="outline" onClick={() => companyStatus.mutate(company)}>{company.status === "ativa" ? "Desativar" : "Ativar"}</Button></div></TableCell></TableRow>)}
              </TableBody></Table></CardContent></Card>
            )}
          </TabsContent>

          <TabsContent value="employees" id="employees" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-lg font-bold">Funcionários</h3><p className="text-sm text-muted-foreground">Registros consolidados por empresa. CPF sempre mascarado.</p></div><div className="relative"><Search className="absolute left-2.5 top-2 size-4 text-muted-foreground" /><Input className="w-56 pl-8" placeholder="Buscar funcionário" value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
            {employees.isLoading ? <LoadingBlock label="Carregando funcionários…" /> : employees.isError ? <ErrorBlock label="Não foi possível carregar os funcionários." /> : !employees.data?.length ? <EmptyBlock label="Nenhum funcionário cadastrado" /> : (
              <Card className="p-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Funcionário</TableHead><TableHead>Empresa</TableHead><TableHead>Matrícula</TableHead><TableHead>Cargo / departamento</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{employees.data.map((e) => <TableRow key={e.id}><TableCell><div className="font-semibold">{e.name}</div><div className="text-xs text-muted-foreground">{e.cpf_masked} · {e.email || "Sem e-mail"}</div></TableCell><TableCell>{e.company_name}</TableCell><TableCell className="font-mono">{e.matricula}</TableCell><TableCell>{[e.cargo, e.department].filter(Boolean).join(" · ") || "—"}</TableCell><TableCell><Badge variant={e.status === "ativo" ? "secondary" : "outline"}>{e.status}</Badge></TableCell></TableRow>)}</TableBody></Table></CardContent></Card>
            )}
          </TabsContent>

          <TabsContent value="plans" id="plans" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold">Planos e faixas</h3><p className="text-sm text-muted-foreground">Defina quantos funcionários cada plano atende e o valor mensal.</p></div><Button onClick={() => openPlan()}><Plus /> Novo plano</Button></div>
            {plans.isLoading ? <LoadingBlock label="Carregando planos…" /> : plans.isError ? <ErrorBlock label="Não foi possível carregar os planos." /> : !plans.data?.length ? <EmptyBlock label="Nenhum plano definido" hint="Comece pela faixa de 0 a 10 funcionários e configure o preço mensal." /> : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{plans.data.map((plan) => <Card key={plan.id} className="overflow-hidden"><div className="h-1 bg-gradient-to-r from-emerald-500 to-sky-400" /><CardHeader className="flex-row items-start justify-between"><div><CardTitle>{plan.name}</CardTitle><p className="mt-1 text-sm text-muted-foreground">{plan.min_employees}–{plan.max_employees ?? "∞"} funcionários</p></div><Button variant="ghost" size="icon" onClick={() => openPlan(plan)} aria-label={`Editar ${plan.name}`}><Pencil /></Button></CardHeader><CardContent><p className="font-mono text-3xl font-bold">{money(plan.monthly_price)}<span className="ml-1 text-sm font-normal text-muted-foreground">/mês</span></p><div className="mt-4 flex justify-between text-xs text-muted-foreground"><span>{plan.active ? "Disponível" : "Arquivado"}</span><span>{(companies.data ?? []).filter((c) => c.plan_id === plan.id).length} empresas</span></div></CardContent></Card>)}</div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={companyOpen} onOpenChange={setCompanyOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{editingCompany ? "Editar empresa" : "Cadastrar empresa"}</DialogTitle><DialogDescription>Dados básicos para identificar a empresa na plataforma.</DialogDescription></DialogHeader><div className="grid gap-4"><div className="space-y-1.5"><Label htmlFor="saas-company-name">Razão social / nome</Label><Input id="saas-company-name" value={companyForm.name} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="saas-company-cnpj">CNPJ</Label><Input id="saas-company-cnpj" value={companyForm.cnpj} onChange={(e) => setCompanyForm({ ...companyForm, cnpj: e.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="saas-company-timezone">Fuso horário</Label><Input id="saas-company-timezone" value={companyForm.timezone} onChange={(e) => setCompanyForm({ ...companyForm, timezone: e.target.value })} /></div></div><DialogFooter><Button variant="outline" onClick={() => setCompanyOpen(false)}>Cancelar</Button><Button disabled={companyForm.name.trim().length < 2 || companySave.isPending} onClick={() => companySave.mutate()}>{editingCompany ? "Salvar" : "Cadastrar"}</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={planOpen} onOpenChange={setPlanOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{editingPlan ? "Editar plano" : "Criar plano"}</DialogTitle><DialogDescription>Defina a faixa de funcionários e o preço mensal em reais.</DialogDescription></DialogHeader><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-1.5 sm:col-span-2"><Label htmlFor="plan-name">Nome do plano</Label><Input id="plan-name" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="Essencial" /></div><div className="space-y-1.5"><Label htmlFor="plan-min">A partir de funcionários</Label><Input id="plan-min" type="number" min="0" value={planForm.min_employees} onChange={(e) => setPlanForm({ ...planForm, min_employees: e.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="plan-max">Até funcionários (vazio = sem limite)</Label><Input id="plan-max" type="number" min={planForm.min_employees} value={planForm.max_employees} onChange={(e) => setPlanForm({ ...planForm, max_employees: e.target.value })} /></div><div className="space-y-1.5 sm:col-span-2"><Label htmlFor="plan-price">Valor mensal (R$)</Label><Input id="plan-price" type="number" min="0" step="0.01" value={planForm.monthly_price} onChange={(e) => setPlanForm({ ...planForm, monthly_price: e.target.value })} /></div><div className="flex items-center gap-2 sm:col-span-2"><input id="plan-active" type="checkbox" checked={planForm.active} onChange={(e) => setPlanForm({ ...planForm, active: e.target.checked })} /><Label htmlFor="plan-active">Plano disponível para novas empresas</Label></div></div><DialogFooter><Button variant="outline" onClick={() => setPlanOpen(false)}>Cancelar</Button><Button disabled={planForm.name.trim().length < 2 || planSave.isPending} onClick={() => planSave.mutate()}>{editingPlan ? "Salvar alterações" : "Criar plano"}</Button></DialogFooter></DialogContent></Dialog>
    </AppShell>
  );
}
