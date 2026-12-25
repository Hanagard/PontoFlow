import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Users, Tags, Search, Plus, Pencil, ShieldCheck, LayoutDashboard, ChevronLeft, ChevronRight, FileText } from "lucide-react";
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

type Company = {
  id: string;
  name: string;
  cnpj: string | null;
  timezone: string;
  status: string;
  employee_count: number;
  active_employee_count: number;
  company_level: string;
  company_level_key: string;
  company_level_min_employees: number;
  company_level_max_employees: number | null;
  company_level_description: string;
  employee_limit: number | null;
  subscription_plan: string | null;
  plan_id: string | null;
  plan_started_at: string | null;
  plan_expires_at: string | null;
  admin_name: string | null;
  admin_email: string | null;
  created_at: string;
};
type Employee = {
  id: string;
  company_id: string;
  company_name: string;
  name: string;
  cpf_masked: string;
  matricula: string;
  email: string | null;
  cargo: string | null;
  department: string | null;
  status: string;
  access_role: "admin" | "gestor" | "funcionario";
};
type Plan = { id: string; name: string; employee_limit: number | null; monthly_price: number; features: string[]; active: boolean; billing?: "mensal" | "vitalicio"; price_on_request?: boolean; maintenance_note?: string | null };
type QuoteRequest = { id: string; company_name: string; contact_name: string; email: string; phone: string; employee_count: number; message: string | null; status: string; created_at: string };
type Overview = { companies: number; active_companies: number; employees: number; active_employees: number; plans: number };

const money = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
const todayIso = () => new Date().toLocaleDateString("en-CA");
const formatDay = (iso: string | null) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—");
const addOneYear = (iso: string) => {
  const [year, month, day] = iso.split("-");
  if (month === "02" && day === "29") return `${Number(year) + 1}-02-28`;
  return `${Number(year) + 1}-${month}-${day}`;
};
const query = (path: string, term: string) => path + (term ? `${path.includes("?") ? "&" : "?"}q=${encodeURIComponent(term)}` : "");
const blankCompany = { name: "", cnpj: "", timezone: "America/Belem", admin_name: "", admin_email: "", admin_password: "", plan_started_at: "", plan_expires_at: "" };
const blankPlan = { name: "", employee_limit: "10", monthly_price: "0", features: "", active: true, billing: "mensal" as "mensal" | "vitalicio", price_on_request: false, maintenance_note: "" };
const TAB_TITLES: Record<string, { title: string; subtitle: string }> = {
  overview: { title: "Visão geral", subtitle: "Gestão SaaS · empresas, colaboradores e planos do Ponto Flow" },
  companies: { title: "Empresas", subtitle: "Clientes do Ponto Flow, responsáveis e planos" },
  employees: { title: "Funcionários", subtitle: "Funcionários agrupados por empresa. CPF sempre mascarado." },
  plans: { title: "Planos", subtitle: "Planos comerciais, limites de equipe e valores mensais" },
  quotes: { title: "Orçamentos", subtitle: "Pedidos enviados pela página pública do Ponto Flow" },
};

function tabFromHash(hash: string) {
  if (hash === "#companies") return "companies";
  if (hash === "#employees") return "employees";
  if (hash === "#plans") return "plans";
  if (hash === "#quotes") return "quotes";
  return "overview";
}

const roleLabel = (role: Employee["access_role"]) => (role === "admin" ? "Administrador" : role === "gestor" ? "Gestor" : "Funcionário");

export default function PainelSaaS() {
  const cache = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const [tab, setTab] = useState(tabFromHash(location.hash));
  const [search, setSearch] = useState("");
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [companyOpen, setCompanyOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [companyForm, setCompanyForm] = useState(blankCompany);
  const [planForm, setPlanForm] = useState(blankPlan);

  // Links do menu usam /saas#companies, /saas#employees, /saas#plans e /saas#quotes: acompanha mudanças de hash sem remontar.
  useEffect(() => {
    setTab(tabFromHash(location.hash));
    setSearch("");
    setSelectedCompany(null);
  }, [location.hash]);

  const changeTab = (value: string) => {
    setTab(value);
    setSearch("");
    setSelectedCompany(null);
    navigate(value === "overview" ? "/saas" : `/saas#${value}`);
  };

  const overview = useQuery<Overview>({ queryKey: ["saas-overview"], queryFn: () => apiGet("/saas/overview"), retry: false });
  const companies = useQuery<Company[]>({ queryKey: ["saas-companies", search], queryFn: () => apiGet(query("/saas/companies", search)), retry: false });
  const employees = useQuery<Employee[]>({
    queryKey: ["saas-employees", selectedCompany?.id ?? "", search],
    queryFn: () => apiGet(query(`/saas/employees?company_id=${selectedCompany?.id ?? ""}`, search)),
    retry: false,
    enabled: !!selectedCompany,
  });
  const plans = useQuery<Plan[]>({ queryKey: ["saas-plans"], queryFn: () => apiGet("/saas/plans"), retry: false });
  const quoteRequests = useQuery<QuoteRequest[]>({ queryKey: ["saas-quote-requests"], queryFn: () => apiGet("/saas/quote-requests"), retry: false });

  const refresh = () => {
    cache.invalidateQueries({ queryKey: ["saas"] });
    cache.invalidateQueries({ queryKey: ["saas-overview"] });
  };

  const companySave = useMutation({
    mutationFn: () => editingCompany
      ? apiPatch<Company>(`/saas/companies/${editingCompany.id}`, { name: companyForm.name, cnpj: companyForm.cnpj, timezone: companyForm.timezone, plan_started_at: companyForm.plan_started_at || null, plan_expires_at: companyForm.plan_expires_at || null })
      : apiPost<Company>("/saas/companies", { name: companyForm.name, cnpj: companyForm.cnpj, timezone: companyForm.timezone, admin_name: companyForm.admin_name, admin_email: companyForm.admin_email, admin_password: companyForm.admin_password }),
    onSuccess: () => { toast.success(editingCompany ? "Empresa atualizada." : "Empresa cadastrada."); setCompanyOpen(false); refresh(); },
    onError: (e) => toast.error(errorMessage(e, "Não foi possível salvar a empresa.")),
  });
  const companyStatus = useMutation({
    mutationFn: (company: Company) => apiPatch(`/saas/companies/${company.id}`, { status: company.status === "ativa" ? "inativa" : "ativa" }),
    onSuccess: refresh,
    onError: (e) => toast.error(errorMessage(e)),
  });
  const planSave = useMutation({
    mutationFn: () => {
      const body = {
        name: planForm.name,
        employee_limit: planForm.employee_limit === "" ? null : Number(planForm.employee_limit),
        monthly_price: planForm.price_on_request ? 0 : Number(planForm.monthly_price),
        features: planForm.features.split("\n").map((feature) => feature.trim()).filter(Boolean),
        active: planForm.active,
        billing: planForm.billing,
        price_on_request: planForm.price_on_request,
        maintenance_note: planForm.maintenance_note.trim() || null,
      };
      return editingPlan ? apiPatch<Plan>(`/saas/plans/${editingPlan.id}`, body) : apiPost<Plan>("/saas/plans", body);
    },
    onSuccess: () => { toast.success(editingPlan ? "Plano atualizado." : "Plano criado."); setPlanOpen(false); cache.invalidateQueries({ queryKey: ["saas-plans"] }); refresh(); },
    onError: (e) => toast.error(errorMessage(e, "Não foi possível salvar o plano.")),
  });
  const assignPlan = useMutation({
    mutationFn: ({ company, planId }: { company: Company; planId: string }) => apiPatch(`/saas/companies/${company.id}`, { plan_id: planId || null }),
    onSuccess: () => { toast.success("Plano da empresa atualizado."); refresh(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const updateQuoteStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => apiPatch<{ id: string; status: string }>(`/saas/quote-requests/${id}`, { status }),
    onSuccess: () => { toast.success("Status do orçamento atualizado."); cache.invalidateQueries({ queryKey: ["saas-quote-requests"] }); },
    onError: (e) => toast.error(errorMessage(e, "Não foi possível atualizar o orçamento.")),
  });

  const openCompany = (company?: Company) => {
    setEditingCompany(company ?? null);
    setCompanyForm(company
      ? { ...blankCompany, name: company.name, cnpj: company.cnpj ?? "", timezone: company.timezone, plan_started_at: company.plan_started_at ?? "", plan_expires_at: company.plan_expires_at ?? "" }
      : blankCompany);
    setCompanyOpen(true);
  };
  const openPlan = (plan?: Plan) => {
    setEditingPlan(plan ?? null);
    setPlanForm(plan
      ? { name: plan.name, employee_limit: plan.employee_limit === null ? "" : String(plan.employee_limit), monthly_price: String(plan.monthly_price), features: plan.features.join("\n"), active: plan.active, billing: plan.billing ?? "mensal", price_on_request: plan.price_on_request ?? false, maintenance_note: plan.maintenance_note ?? "" }
      : blankPlan);
    setPlanOpen(true);
  };

  const companyInvalid = companyForm.name.trim().length < 2
    || (!!companyForm.plan_started_at && !!companyForm.plan_expires_at && companyForm.plan_expires_at < companyForm.plan_started_at)
    || (!editingCompany && (companyForm.admin_name.trim().length < 2 || !companyForm.admin_email.includes("@") || companyForm.admin_password.length < 8));

  return (
    <AppShell title={TAB_TITLES[tab].title} subtitle={TAB_TITLES[tab].subtitle}>
      <div className="space-y-6">
        <Tabs value={tab} onValueChange={changeTab}>
          <TabsList className="w-full justify-start sm:w-fit">
            <TabsTrigger value="overview"><LayoutDashboard className="size-4" /> Visão geral</TabsTrigger>
            <TabsTrigger value="companies"><Building2 className="size-4" /> Empresas</TabsTrigger>
            <TabsTrigger value="employees"><Users className="size-4" /> Funcionários</TabsTrigger>
            <TabsTrigger value="plans"><Tags className="size-4" /> Planos</TabsTrigger>
            <TabsTrigger value="quotes"><FileText className="size-4" /> Orçamentos {quoteRequests.data?.length ? `(${quoteRequests.data.length})` : ""}</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-foreground/80 bg-card p-5 sm:p-7">
              <div className="space-y-1.5"><div className="flex items-center gap-2 text-[#b8431f] dark:text-[#e8a48b]"><ShieldCheck className="size-4" /><span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em]">Central SaaS</span></div><h2 className="font-heading text-2xl font-semibold tracking-tight">Ponto Flow em um só lugar</h2><p className="max-w-xl text-sm text-muted-foreground">Acompanhe empresas, cadastre equipes e configure planos comerciais e portes empresariais.</p></div>
              <div className="rounded-md border border-border bg-background px-4 py-3"><p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Portes configuráveis</p><p className="mt-1 text-sm font-semibold">0 a 101+ funcionários</p></div>
            </div>

            {overview.isError ? <ErrorBlock label="Não foi possível carregar a visão geral SaaS." /> : null}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <KpiCard label="Empresas" value={overview.data?.companies ?? "—"} hint={`${overview.data?.active_companies ?? 0} ativas`} />
              <KpiCard label="Funcionários" value={overview.data?.employees ?? "—"} hint={`${overview.data?.active_employees ?? 0} ativos`} tone="good" />
              <KpiCard label="Planos" value={overview.data?.plans ?? "—"} hint="Planos comerciais cadastrados" tone="info" />
              <KpiCard label="Empresas sem plano" value={(companies.data ?? []).filter((c) => !c.plan_id).length} hint="Atribua um plano na lista de empresas" tone="warn" />
            </div>
          </TabsContent>

          <TabsContent value="companies" id="companies" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-end gap-3">
              <div className="flex gap-2"><div className="relative"><Search className="absolute left-2.5 top-2 size-4 text-muted-foreground" /><Input className="w-56 pl-8" placeholder="Buscar empresa" value={search} onChange={(e) => setSearch(e.target.value)} /></div><Button onClick={() => openCompany()}><Plus /> Nova empresa</Button></div>
            </div>
            {companies.isLoading ? <LoadingBlock label="Carregando empresas…" /> : companies.isError ? <ErrorBlock label="Não foi possível carregar as empresas." /> : !companies.data?.length ? <EmptyBlock label="Nenhuma empresa cadastrada" hint="Cadastre a primeira empresa para começar." /> : (
              <Card className="p-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Empresa</TableHead><TableHead>Responsável</TableHead><TableHead>Funcionários</TableHead><TableHead>Porte empresarial</TableHead><TableHead>Plano</TableHead><TableHead>Vigência</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader><TableBody>
                {companies.data.map((company) => <TableRow key={company.id}><TableCell><div className="font-semibold">{company.name}</div><div className="text-xs text-muted-foreground">{company.cnpj || "CNPJ não informado"}</div></TableCell><TableCell><div>{company.admin_name || "—"}</div><div className="text-xs text-muted-foreground">{company.admin_email || "—"}</div></TableCell><TableCell><span className="font-mono font-semibold">{company.active_employee_count}</span><span className="text-muted-foreground"> / {company.employee_count}</span></TableCell><TableCell><Badge variant="outline">{company.company_level}</Badge><div className="text-xs text-muted-foreground">Limite do plano: {company.employee_limit ?? "sem limite"}</div></TableCell><TableCell><Select value={company.plan_id ?? "none"} onValueChange={(v) => assignPlan.mutate({ company, planId: v === "none" ? "" : v })}><SelectTrigger className="w-40"><SelectValue>{company.plan_id ? plans.data?.find((p) => p.id === company.plan_id)?.name ?? "Plano atribuído" : "Sem plano"}</SelectValue></SelectTrigger><SelectContent><SelectItem value="none">Sem plano</SelectItem>{plans.data?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></TableCell><TableCell>{company.plan_expires_at ? <><div className="font-mono text-xs">{formatDay(company.plan_expires_at)}</div>{company.plan_expires_at < todayIso() ? <Badge variant="outline">Vencido</Badge> : <span className="text-xs text-muted-foreground">Início {formatDay(company.plan_started_at)}</span>}</> : <span className="text-muted-foreground">—</span>}</TableCell><TableCell><Badge variant={company.status === "ativa" ? "secondary" : "outline"}>{company.status === "ativa" ? "Ativa" : "Inativa"}</Badge></TableCell><TableCell><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => openCompany(company)} aria-label={`Editar ${company.name}`}><Pencil /></Button><Button size="sm" variant="outline" onClick={() => companyStatus.mutate(company)}>{company.status === "ativa" ? "Desativar" : "Ativar"}</Button></div></TableCell></TableRow>)}
              </TableBody></Table></CardContent></Card>
            )}
          </TabsContent>

          <TabsContent value="employees" id="employees" className="mt-4 space-y-4">
            {!selectedCompany ? (
              <>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div><h3 className="text-lg font-bold">Funcionários por empresa</h3><p className="text-sm text-muted-foreground">Escolha uma empresa para ver os funcionários cadastrados.</p></div>
                  <div className="relative"><Search className="absolute left-2.5 top-2 size-4 text-muted-foreground" /><Input className="w-56 pl-8" placeholder="Buscar empresa" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                </div>
                {companies.isLoading ? <LoadingBlock label="Carregando empresas…" /> : companies.isError ? <ErrorBlock label="Não foi possível carregar as empresas." /> : !companies.data?.length ? <EmptyBlock label="Nenhuma empresa cadastrada" hint="Cadastre uma empresa para ver os funcionários." /> : (
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {companies.data.map((company) => (
                      <button key={company.id} type="button" onClick={() => { setSelectedCompany(company); setSearch(""); }} className="rounded-md border border-border bg-card p-4 text-left transition-colors hover:border-foreground/50 hover:bg-accent" data-testid={`saas-employee-company-${company.id}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{company.name}</p>
                            <p className="text-xs text-muted-foreground">{company.cnpj || "CNPJ não informado"}</p>
                          </div>
                          <Badge variant={company.status === "ativa" ? "secondary" : "outline"}>{company.status === "ativa" ? "Ativa" : "Inativa"}</Badge>
                        </div>
                        <div className="mt-4 flex items-end justify-between gap-2 border-t border-border pt-3">
                          <div>
                            <p className="font-mono text-2xl leading-none font-semibold">{company.employee_count}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{company.employee_count === 1 ? "funcionário" : "funcionários"} · {company.active_employee_count} ativos</p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#b8431f] dark:text-[#e8a48b]">Ver funcionários <ChevronRight className="size-3.5" aria-hidden="true" /></span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Button variant="outline" size="sm" onClick={() => { setSelectedCompany(null); setSearch(""); }} data-testid="saas-employees-back"><ChevronLeft /> Empresas</Button>
                    <div><h3 className="text-lg font-bold">{selectedCompany.name}</h3><p className="text-sm text-muted-foreground">{selectedCompany.employee_count} {selectedCompany.employee_count === 1 ? "funcionário" : "funcionários"} · {selectedCompany.active_employee_count} ativos</p></div>
                  </div>
                  <div className="relative"><Search className="absolute left-2.5 top-2 size-4 text-muted-foreground" /><Input className="w-56 pl-8" placeholder="Buscar funcionário" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                </div>
                {employees.isLoading ? <LoadingBlock label="Carregando funcionários…" /> : employees.isError ? <ErrorBlock label="Não foi possível carregar os funcionários." /> : !employees.data?.length ? <EmptyBlock label="Nenhum funcionário nesta empresa" hint={search ? "Tente outro termo de busca." : "Esta empresa ainda não tem funcionários cadastrados."} /> : (
                  <Card className="p-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Funcionário</TableHead><TableHead>Perfil</TableHead><TableHead>Matrícula</TableHead><TableHead>Cargo / departamento</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{employees.data.map((e) => <TableRow key={e.id}><TableCell><div className="font-semibold">{e.name}</div><div className="text-xs text-muted-foreground">{e.cpf_masked} · {e.email || "Sem e-mail"}</div></TableCell><TableCell>{roleLabel(e.access_role)}</TableCell><TableCell className="font-mono">{e.matricula}</TableCell><TableCell>{[e.cargo, e.department].filter(Boolean).join(" · ") || "—"}</TableCell><TableCell><Badge variant={e.status === "ativo" ? "secondary" : "outline"}>{e.status}</Badge></TableCell></TableRow>)}</TableBody></Table></CardContent></Card>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="plans" id="plans" className="mt-4 space-y-6">
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold">Planos comerciais</h3><p className="text-sm text-muted-foreground">Defina limite de ativos, mensalidade e funcionalidades contratadas.</p></div><Button onClick={() => openPlan()}><Plus /> Novo plano</Button></div>
              {plans.isLoading ? <LoadingBlock label="Carregando planos…" /> : plans.isError ? <ErrorBlock label="Não foi possível carregar os planos." /> : !plans.data?.length ? <EmptyBlock label="Nenhum plano comercial definido" hint="Crie planos com os limites e funcionalidades que você oferecerá." /> : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{plans.data.map((plan) => {
  const lifetime = plan.billing === "vitalicio";
  const onRequest = plan.price_on_request || (lifetime && plan.monthly_price === 0);
  return <Card key={plan.id} className="overflow-hidden">
<div className="h-1 bg-[#b8431f]" />
<CardHeader className="flex flex-row items-start justify-between">
<div>
<div className="flex flex-wrap items-center gap-2"><CardTitle>{plan.name}</CardTitle>{lifetime ? <Badge variant="secondary">Licença vitalícia</Badge> : null}</div>
<p className="mt-1 text-sm text-muted-foreground">{lifetime && plan.employee_limit === null ? "Sem limite de funcionários" : `Limite: ${plan.employee_limit ?? "sem limite"} funcionários ativos`}</p>
</div>
<Button variant="ghost" size="icon" onClick={() => openPlan(plan)} aria-label={`Editar ${plan.name}`}>
<Pencil />
</Button>
</CardHeader>
<CardContent>
{onRequest ? <p className="font-mono text-3xl font-bold">Sob orçamento</p> : <p className="font-mono text-3xl font-bold">{money(plan.monthly_price)}<span className="ml-1 text-sm font-normal text-muted-foreground">{lifetime ? " única" : "/mês"}</span></p>}
{plan.maintenance_note ? <p className="mt-3 text-xs text-muted-foreground">{plan.maintenance_note}</p> : null}
{plan.features.length ? <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{plan.features.map((feature) => <li key={feature}>{feature}</li>)}</ul> : null}
<div className="mt-4 flex justify-between text-xs text-muted-foreground">
<span>{plan.active ? "Disponível" : "Arquivado"}</span>
<span>{(companies.data ?? []).filter((c) => c.plan_id === plan.id).length} empresas</span>
</div>
</CardContent>
</Card>;
})}</div>
              )}
            </section>
          </TabsContent>

          <TabsContent value="quotes" id="quotes" className="mt-4 space-y-4">
            <div><h3 className="text-lg font-bold">Pedidos de orçamento</h3><p className="text-sm text-muted-foreground">Contatos enviados pela página pública do Ponto Flow.</p></div>
            {quoteRequests.isLoading ? <LoadingBlock label="Carregando pedidos…" /> : quoteRequests.isError ? <ErrorBlock label="Não foi possível carregar pedidos de orçamento." /> : !quoteRequests.data?.length ? <EmptyBlock label="Nenhum pedido recebido" hint="Quando alguém solicitar orçamento pela página pública, ele aparecerá aqui." /> : (
              <Card className="p-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Empresa</TableHead><TableHead>Contato</TableHead><TableHead>Funcionários</TableHead><TableHead>Mensagem</TableHead><TableHead>Status</TableHead><TableHead>Recebido em</TableHead></TableRow></TableHeader><TableBody>{quoteRequests.data.map((q) => <TableRow key={q.id}><TableCell><b>{q.company_name}</b></TableCell><TableCell>{q.contact_name}<div className="text-xs"><a className="text-primary hover:underline" href={`mailto:${q.email}`}>{q.email}</a></div><div className="text-xs"><a className="text-primary hover:underline" href={`tel:${q.phone}`}>{q.phone}</a></div></TableCell><TableCell className="font-mono">{q.employee_count.toLocaleString("pt-BR")}</TableCell><TableCell className="max-w-xs whitespace-normal">{q.message || "—"}</TableCell><TableCell><Select value={q.status} onValueChange={(status) => updateQuoteStatus.mutate({ id: q.id, status })}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="novo">Novo</SelectItem><SelectItem value="em_atendimento">Em atendimento</SelectItem><SelectItem value="respondido">Respondido</SelectItem><SelectItem value="arquivado">Arquivado</SelectItem></SelectContent></Select></TableCell><TableCell className="font-mono text-xs">{new Date(q.created_at).toLocaleString("pt-BR")}</TableCell></TableRow>)}</TableBody></Table></CardContent></Card>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={companyOpen} onOpenChange={setCompanyOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{editingCompany ? "Editar empresa" : "Cadastrar empresa"}</DialogTitle><DialogDescription>{editingCompany ? "Dados da empresa e vigência do plano contratado." : "O cadastro cria o acesso inicial do administrador da empresa."}</DialogDescription></DialogHeader><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-1.5 sm:col-span-2"><Label htmlFor="saas-company-name">Razão social / nome</Label><Input id="saas-company-name" value={companyForm.name} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="saas-company-cnpj">CNPJ</Label><Input id="saas-company-cnpj" value={companyForm.cnpj} onChange={(e) => setCompanyForm({ ...companyForm, cnpj: e.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="saas-company-timezone">Fuso horário</Label><Input id="saas-company-timezone" value={companyForm.timezone} onChange={(e) => setCompanyForm({ ...companyForm, timezone: e.target.value })} /></div>{editingCompany ? (editingCompany.plan_id ? <><div className="space-y-1.5"><Label htmlFor="saas-company-plan-start">Início do plano</Label><Input id="saas-company-plan-start" type="date" value={companyForm.plan_started_at} onChange={(e) => { const value = e.target.value; setCompanyForm({ ...companyForm, plan_started_at: value, plan_expires_at: value && (!companyForm.plan_expires_at || companyForm.plan_expires_at < value) ? addOneYear(value) : companyForm.plan_expires_at }); }} /></div><div className="space-y-1.5"><Label htmlFor="saas-company-plan-expires">Vencimento do plano</Label><Input id="saas-company-plan-expires" type="date" value={companyForm.plan_expires_at} onChange={(e) => setCompanyForm({ ...companyForm, plan_expires_at: e.target.value })} /></div><p className="text-xs text-muted-foreground sm:col-span-2">Ao escolher o início, o vencimento é preenchido para 1 ano depois. Deixe o vencimento em branco para o plano não vencer.</p></> : <p className="text-xs text-muted-foreground sm:col-span-2">Atribua um plano na lista de empresas para definir a vigência.</p>) : null}{!editingCompany ? <><div className="space-y-1.5"><Label htmlFor="saas-company-admin-name">Responsável</Label><Input id="saas-company-admin-name" value={companyForm.admin_name} onChange={(e) => setCompanyForm({ ...companyForm, admin_name: e.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="saas-company-admin-email">E-mail de acesso</Label><Input id="saas-company-admin-email" type="email" value={companyForm.admin_email} onChange={(e) => setCompanyForm({ ...companyForm, admin_email: e.target.value })} /></div><div className="space-y-1.5 sm:col-span-2"><Label htmlFor="saas-company-admin-password">Senha inicial (mínimo 8 caracteres, letras e números)</Label><Input id="saas-company-admin-password" type="password" minLength={8} value={companyForm.admin_password} onChange={(e) => setCompanyForm({ ...companyForm, admin_password: e.target.value })} /></div></> : null}</div><DialogFooter><Button variant="outline" onClick={() => setCompanyOpen(false)}>Cancelar</Button><Button disabled={companyInvalid || companySave.isPending} onClick={() => companySave.mutate()}>{editingCompany ? "Salvar" : "Criar empresa"}</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={planOpen} onOpenChange={setPlanOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{editingPlan ? "Editar plano" : "Criar plano"}</DialogTitle><DialogDescription>{planForm.billing === "vitalicio" ? "Licença paga uma vez, com ou sem valor definido em orçamento." : "O plano define o limite de funcionários ativos, o preço mensal e as funcionalidades."}</DialogDescription></DialogHeader><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-1.5 sm:col-span-2"><Label htmlFor="plan-name">Nome do plano</Label><Input id="plan-name" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="Essencial" /></div><div className="space-y-1.5 sm:col-span-2"><Label htmlFor="plan-billing">Cobrança</Label><Select value={planForm.billing} onValueChange={(v) => setPlanForm({ ...planForm, billing: v as "mensal" | "vitalicio", employee_limit: v === "vitalicio" ? "" : planForm.employee_limit })}><SelectTrigger id="plan-billing"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="mensal">Mensal</SelectItem><SelectItem value="vitalicio">Licença vitalícia (pagamento único)</SelectItem></SelectContent></Select></div><div className="space-y-1.5 sm:col-span-2"><Label htmlFor="plan-limit">Limite de funcionários ativos (vazio = sem limite)</Label><Input id="plan-limit" type="number" min="1" value={planForm.employee_limit} onChange={(e) => setPlanForm({ ...planForm, employee_limit: e.target.value })} /></div><div className="space-y-1.5 sm:col-span-2"><Label htmlFor="plan-price">{planForm.billing === "vitalicio" ? "Valor da licença (R$)" : "Valor mensal (R$)"}</Label><Input id="plan-price" type="number" min="0" step="0.01" disabled={planForm.price_on_request} value={planForm.price_on_request ? "0" : planForm.monthly_price} onChange={(e) => setPlanForm({ ...planForm, monthly_price: e.target.value })} /></div><div className="space-y-1.5 sm:col-span-2"><Label htmlFor="plan-features">Funcionalidades (uma por linha)</Label><textarea id="plan-features" className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={planForm.features} onChange={(e) => setPlanForm({ ...planForm, features: e.target.value })} /></div><div className="flex items-center gap-2 sm:col-span-2"><input id="plan-on-request" type="checkbox" checked={planForm.price_on_request} onChange={(e) => setPlanForm({ ...planForm, price_on_request: e.target.checked, monthly_price: e.target.checked ? "0" : planForm.monthly_price })} /><Label htmlFor="plan-on-request">Preço sob orçamento (proposta caso a caso)</Label></div><div className="space-y-1.5 sm:col-span-2"><Label htmlFor="plan-maintenance">Manutenção anual (observação)</Label><Input id="plan-maintenance" value={planForm.maintenance_note} onChange={(e) => setPlanForm({ ...planForm, maintenance_note: e.target.value })} placeholder="Manutenção anual cobrada à parte, sob orçamento" maxLength={300} /></div><div className="flex items-center gap-2 sm:col-span-2"><input id="plan-active" type="checkbox" checked={planForm.active} onChange={(e) => setPlanForm({ ...planForm, active: e.target.checked })} /><Label htmlFor="plan-active">Plano disponível para novas empresas</Label></div></div><DialogFooter><Button variant="outline" onClick={() => setPlanOpen(false)}>Cancelar</Button><Button disabled={planForm.name.trim().length < 2 || planSave.isPending} onClick={() => planSave.mutate()}>{editingPlan ? "Salvar alterações" : "Criar plano"}</Button></DialogFooter></DialogContent></Dialog>
    </AppShell>
  );
}
