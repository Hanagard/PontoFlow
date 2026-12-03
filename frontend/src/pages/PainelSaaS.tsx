import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Users, Tags, Search, Plus, Pencil, ShieldCheck, FileText } from "lucide-react";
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

type Company = { id: string; name: string; cnpj: string | null; timezone: string; status: string; employee_count: number; active_employee_count: number; company_level: string; company_level_key: string; company_level_min_employees: number; company_level_max_employees: number | null; company_level_description: string; employee_limit: number | null; subscription_plan: string | null; plan_id: string | null; admin_name: string | null; admin_email: string | null; created_at: string };
type Employee = { id: string; company_id: string; company_name: string; name: string; cpf_masked: string; matricula: string; email: string | null; cargo: string | null; department: string | null; status: string; access_role: "admin" | "gestor" | "funcionario" };
type Plan = { id: string; name: string; employee_limit: number | null; monthly_price: number; features: string[]; active: boolean };
type QuoteRequest = { id: string; company_name: string; contact_name: string; email: string; phone: string; employee_count: number; message: string | null; status: string; created_at: string };
type Overview = { companies: number; active_companies: number; employees: number; active_employees: number; plans: number };
const money = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
const query = (path: string, term: string) => path + (term ? `?q=${encodeURIComponent(term)}` : "");
const emptyCompany = { name: "", cnpj: "", timezone: "America/Belem", admin_name: "", admin_email: "", admin_password: "" };
const emptyPlan = { name: "", employee_limit: "10", monthly_price: "0", features: "", active: true };
const companyLevels = [
  { name: "Starter", range: "0–5", description: "Microempresas e operações iniciais." },
  { name: "Small", range: "6–10", description: "Pequenos negócios em crescimento." },
  { name: "Basic", range: "11–20", description: "Pequenas empresas com equipes estruturadas." },
  { name: "Standard", range: "21–35", description: "Empresas com equipes operacionais maiores." },
  { name: "Professional", range: "36–50", description: "Empresas com departamentos e gestores." },
  { name: "Business", range: "51–75", description: "Empresas de médio porte." },
  { name: "Corporate", range: "76–100", description: "Empresas com operações mais complexas." },
  { name: "Enterprise", range: "101+", description: "Grandes empresas e operações corporativas." },
];

export default function PainelSaaS() {
  const cache = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const tab = location.hash === "#employees" ? "employees" : location.hash === "#plans" ? "plans" : location.hash === "#quotes" ? "quotes" : "overview";
  const selectTab = (value: string) => navigate(value === "overview" ? "/saas#companies" : `/saas#${value}`, { replace: true });
  const [search, setSearch] = useState("");
  const [companyOpen, setCompanyOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [companyForm, setCompanyForm] = useState(emptyCompany);
  const [planForm, setPlanForm] = useState(emptyPlan);
  const overview = useQuery<Overview>({ queryKey: ["saas-overview"], queryFn: () => apiGet("/saas/overview"), retry: false });
  const companies = useQuery<Company[]>({ queryKey: ["saas-companies", search], queryFn: () => apiGet(query("/saas/companies", search)), retry: false });
  const employees = useQuery<Employee[]>({ queryKey: ["saas-employees", search], queryFn: () => apiGet(query("/saas/employees", search)), retry: false });
  const plans = useQuery<Plan[]>({ queryKey: ["saas-plans"], queryFn: () => apiGet("/saas/plans"), retry: false });
  const quoteRequests = useQuery<QuoteRequest[]>({ queryKey: ["saas-quote-requests"], queryFn: () => apiGet("/saas/quote-requests"), retry: false });
  const refresh = () => { cache.invalidateQueries({ queryKey: ["saas"] }); cache.invalidateQueries({ queryKey: ["saas-overview"] }); };
  const saveCompany = useMutation({
    mutationFn: () => editing ? apiPatch<Company>(`/saas/companies/${editing.id}`, companyForm) : apiPost<Company>("/saas/companies", companyForm),
    onSuccess: () => { toast.success(editing ? "Empresa atualizada." : "Empresa cadastrada."); setCompanyOpen(false); refresh(); },
    onError: (e) => toast.error(errorMessage(e, "Não foi possível salvar a empresa.")),
  });
  const toggleCompany = useMutation({
    mutationFn: (c: Company) => apiPatch(`/saas/companies/${c.id}`, { status: c.status === "ativa" ? "inativa" : "ativa" }),
    onSuccess: refresh, onError: (e) => toast.error(errorMessage(e)),
  });
  const savePlan = useMutation({
    mutationFn: () => {
      const body = { name: planForm.name, employee_limit: planForm.employee_limit === "" ? null : Number(planForm.employee_limit), monthly_price: Number(planForm.monthly_price), features: planForm.features.split("\n").map((feature) => feature.trim()).filter(Boolean), active: planForm.active };
      return editingPlan ? apiPatch<Plan>(`/saas/plans/${editingPlan.id}`, body) : apiPost<Plan>("/saas/plans", body);
    },
    onSuccess: () => { toast.success("Plano salvo."); setPlanOpen(false); cache.invalidateQueries({ queryKey: ["saas-plans"] }); refresh(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const assign = useMutation({
    mutationFn: ({ company, id }: { company: Company; id: string }) => apiPatch(`/saas/companies/${company.id}`, { plan_id: id || null }),
    onSuccess: refresh, onError: (e) => toast.error(errorMessage(e)),
  });
  const updateQuoteStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => apiPatch<{ id: string; status: string }>(`/saas/quote-requests/${id}`, { status }),
    onSuccess: () => { toast.success("Status do orçamento atualizado."); cache.invalidateQueries({ queryKey: ["saas-quote-requests"] }); },
    onError: (e) => toast.error(errorMessage(e, "Não foi possível atualizar o orçamento.")),
  });
  const openCompany = (c?: Company) => {
    setEditing(c ?? null);
    setCompanyForm(c ? { ...emptyCompany, name: c.name, cnpj: c.cnpj ?? "", timezone: c.timezone } : emptyCompany);
    setCompanyOpen(true);
  };
  const openPlan = (p?: Plan) => {
    setEditingPlan(p ?? null);
    setPlanForm(p ? { name: p.name, employee_limit: p.employee_limit === null ? "" : String(p.employee_limit), monthly_price: String(p.monthly_price), features: p.features.join("\n"), active: p.active } : emptyPlan);
    setPlanOpen(true);
  };
  return <AppShell title="Visão geral" subtitle="Gestão SaaS · empresas, colaboradores e planos do Ponto Flow">
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#0f172a] to-[#153b34] p-6 text-white">
        <div><div className="flex items-center gap-2 text-emerald-300"><ShieldCheck className="size-4" /><span className="text-xs font-bold uppercase tracking-widest">Central SaaS</span></div><h2 className="mt-2 text-2xl font-bold">Ponto Flow em um só lugar</h2><p className="mt-1 text-sm text-slate-300">Empresas, funcionários e planos por faixa.</p></div>
        <div className="rounded-xl border border-white/15 p-4"><p className="text-xs text-slate-300">Faixa inicial</p><p className="font-semibold">0 a 10 funcionários</p></div>
      </div>
      {overview.isError ? <ErrorBlock label="Não foi possível carregar a visão geral." /> : null}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Empresas" value={overview.data?.companies ?? "—"} hint={`${overview.data?.active_companies ?? 0} ativas`} />
        <KpiCard label="Funcionários" value={overview.data?.employees ?? "—"} hint={`${overview.data?.active_employees ?? 0} ativos`} tone="good" />
        <KpiCard label="Planos" value={overview.data?.plans ?? "—"} hint="Faixas de cobrança" tone="info" />
        <KpiCard label="Sem plano" value={(companies.data ?? []).filter((c) => !c.plan_id).length} hint="Empresas sem faixa atribuída" tone="warn" />
      </div>
      <Tabs value={tab} onValueChange={selectTab}>
        <TabsList className="w-full justify-start sm:w-fit"><TabsTrigger value="overview"><Building2 className="size-4" /> Empresas</TabsTrigger><TabsTrigger value="employees"><Users className="size-4" /> Funcionários</TabsTrigger><TabsTrigger value="plans"><Tags className="size-4" /> Planos</TabsTrigger><TabsTrigger value="quotes"><FileText className="size-4" /> Orçamentos {quoteRequests.data?.length ? `(${quoteRequests.data.length})` : ""}</TabsTrigger></TabsList>
        <TabsContent value="overview" id="companies" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold">Empresas cadastradas</h3><p className="text-sm text-muted-foreground">Cadastro e acompanhamento dos clientes.</p></div><div className="flex gap-2"><div className="relative"><Search className="absolute left-2.5 top-2 size-4 text-muted-foreground" /><Input className="w-56 pl-8" placeholder="Buscar empresa" value={search} onChange={(e) => setSearch(e.target.value)} /></div><Button onClick={() => openCompany()}><Plus /> Nova empresa</Button></div></div>
          {companies.isLoading ? <LoadingBlock label="Carregando empresas…" /> : companies.isError ? <ErrorBlock label="Não foi possível carregar empresas." /> : !companies.data?.length ? <EmptyBlock label="Nenhuma empresa cadastrada" /> : <Card className="p-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Empresa</TableHead><TableHead>Responsável</TableHead><TableHead>Funcionários</TableHead><TableHead>Porte empresarial</TableHead><TableHead>Plano</TableHead><TableHead>Status</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader><TableBody>{companies.data.map((c) => <TableRow key={c.id}><TableCell><b>{c.name}</b><div className="text-xs text-muted-foreground">{c.cnpj || "CNPJ não informado"}</div></TableCell><TableCell>{c.admin_name || "—"}<div className="text-xs text-muted-foreground">{c.admin_email || "—"}</div></TableCell><TableCell>{c.active_employee_count} ativos / {c.employee_count} cadastrados</TableCell><TableCell><Badge variant="outline">{c.company_level}</Badge><div className="text-xs text-muted-foreground">Limite do plano: {c.employee_limit ?? "sem limite"}</div></TableCell><TableCell><Select value={c.plan_id ?? "none"} onValueChange={(id) => assign.mutate({ company: c, id: id === "none" ? "" : id })}><SelectTrigger className="w-40"><SelectValue>{plans.data?.find((p) => p.id === c.plan_id)?.name ?? "Sem plano"}</SelectValue></SelectTrigger><SelectContent><SelectItem value="none">Sem plano</SelectItem>{plans.data?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></TableCell><TableCell><Badge variant={c.status === "ativa" ? "secondary" : "outline"}>{c.status}</Badge></TableCell><TableCell><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => openCompany(c)} aria-label={`Editar ${c.name}`}><Pencil /></Button><Button size="sm" variant="outline" onClick={() => toggleCompany.mutate(c)}>{c.status === "ativa" ? "Desativar" : "Ativar"}</Button></div></TableCell></TableRow>)}</TableBody></Table></CardContent></Card>}
        </TabsContent>
        <TabsContent value="employees" id="employees" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-lg font-bold">Funcionários</h3><p className="text-sm text-muted-foreground">CPF exibido sempre mascarado.</p></div><div className="relative"><Search className="absolute left-2.5 top-2 size-4 text-muted-foreground" /><Input className="w-56 pl-8" placeholder="Buscar funcionário" value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
          {employees.isLoading ? <LoadingBlock label="Carregando funcionários…" /> : employees.isError ? <ErrorBlock label="Não foi possível carregar funcionários." /> : !employees.data?.length ? <EmptyBlock label="Nenhum funcionário cadastrado" /> : <Card className="p-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Funcionário</TableHead><TableHead>Perfil</TableHead><TableHead>Empresa</TableHead><TableHead>Matrícula</TableHead><TableHead>Cargo / departamento</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{employees.data.map((e) => <TableRow key={e.id}><TableCell><b>{e.name}</b><div className="text-xs text-muted-foreground">{e.cpf_masked} · {e.email || "Sem e-mail"}</div></TableCell><TableCell>{e.access_role === "admin" ? "Administrador" : e.access_role === "gestor" ? "Gestor" : "Funcionário"}</TableCell><TableCell>{e.company_name}</TableCell><TableCell>{e.matricula}</TableCell><TableCell>{[e.cargo, e.department].filter(Boolean).join(" · ") || "—"}</TableCell><TableCell><Badge variant={e.status === "ativo" ? "secondary" : "outline"}>{e.status}</Badge></TableCell></TableRow>)}</TableBody></Table></CardContent></Card>}
        </TabsContent>
        <TabsContent value="plans" id="plans" className="mt-4 space-y-6">
          <section className="space-y-3"><div><h3 className="text-lg font-bold">Níveis de porte empresarial</h3><p className="text-sm text-muted-foreground">Calculados automaticamente pelo número de funcionários ativos. Independentes do plano comercial.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{companyLevels.map((level) => <Card key={level.name}><CardHeader className="p-4 pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="text-base">{level.name}</CardTitle><Badge variant="outline">{level.range}</Badge></div></CardHeader><CardContent className="px-4 pb-4 text-xs text-muted-foreground">{level.description}</CardContent></Card>)}</div></section>
          <section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold">Planos comerciais</h3><p className="text-sm text-muted-foreground">Defina limite de ativos, mensalidade e funcionalidades contratadas.</p></div><Button onClick={() => openPlan()}><Plus /> Novo plano</Button></div>
          {plans.isLoading ? <LoadingBlock label="Carregando planos…" /> : plans.isError ? <ErrorBlock label="Não foi possível carregar planos." /> : !plans.data?.length ? <EmptyBlock label="Nenhum plano comercial definido" hint="Crie planos com os limites e funcionalidades que você oferecerá." /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{plans.data.map((p) => <Card key={p.id}><CardHeader className="flex-row items-start justify-between"><div><CardTitle>{p.name}</CardTitle><p className="mt-1 text-sm text-muted-foreground">Limite: {p.employee_limit ?? "sem limite"} funcionários ativos</p></div><Button variant="ghost" size="icon" onClick={() => openPlan(p)}><Pencil /></Button></CardHeader><CardContent><p className="font-mono text-3xl font-bold">{money(p.monthly_price)}<span className="ml-1 text-sm font-normal text-muted-foreground">/mês</span></p>{p.features.length ? <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{p.features.map((feature) => <li key={feature}>{feature}</li>)}</ul> : null}<p className="mt-3 text-xs text-muted-foreground">{p.active ? "Disponível" : "Arquivado"}</p></CardContent></Card>)}</div>}</section>
        </TabsContent>
        <TabsContent value="quotes" id="quotes" className="mt-4 space-y-4">
          <div><h3 className="text-lg font-bold">Pedidos de orçamento</h3><p className="text-sm text-muted-foreground">Contatos enviados pela página pública do Ponto Flow.</p></div>
          {quoteRequests.isLoading ? <LoadingBlock label="Carregando pedidos…" /> : quoteRequests.isError ? <ErrorBlock label="Não foi possível carregar pedidos de orçamento." /> : !quoteRequests.data?.length ? <EmptyBlock label="Nenhum pedido recebido" hint="Quando alguém solicitar orçamento pela página pública, ele aparecerá aqui." /> : <Card className="p-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Empresa</TableHead><TableHead>Contato</TableHead><TableHead>Funcionários</TableHead><TableHead>Mensagem</TableHead><TableHead>Status</TableHead><TableHead>Recebido em</TableHead></TableRow></TableHeader><TableBody>{quoteRequests.data.map((q) => <TableRow key={q.id}><TableCell><b>{q.company_name}</b></TableCell><TableCell>{q.contact_name}<div className="text-xs"><a className="text-primary hover:underline" href={`mailto:${q.email}`}>{q.email}</a></div><div className="text-xs"><a className="text-primary hover:underline" href={`tel:${q.phone}`}>{q.phone}</a></div></TableCell><TableCell>{q.employee_count.toLocaleString("pt-BR")}</TableCell><TableCell className="max-w-xs whitespace-normal">{q.message || "—"}</TableCell><TableCell><Select value={q.status} onValueChange={(status) => updateQuoteStatus.mutate({ id: q.id, status })}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="novo">Novo</SelectItem><SelectItem value="em_atendimento">Em atendimento</SelectItem><SelectItem value="respondido">Respondido</SelectItem><SelectItem value="arquivado">Arquivado</SelectItem></SelectContent></Select></TableCell><TableCell>{new Date(q.created_at).toLocaleString("pt-BR")}</TableCell></TableRow>)}</TableBody></Table></CardContent></Card>}
        </TabsContent>
      </Tabs>
    </div>
    <Dialog open={companyOpen} onOpenChange={setCompanyOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{editing ? "Editar empresa" : "Cadastrar empresa"}</DialogTitle><DialogDescription>O cadastro cria o acesso inicial do administrador da empresa.</DialogDescription></DialogHeader><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1"><Label>Nome da empresa</Label><Input value={companyForm.name} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} /></div><div className="space-y-1"><Label>CNPJ</Label><Input value={companyForm.cnpj} onChange={(e) => setCompanyForm({ ...companyForm, cnpj: e.target.value })} /></div><div className="space-y-1"><Label>Responsável</Label><Input value={companyForm.admin_name} disabled={!!editing} onChange={(e) => setCompanyForm({ ...companyForm, admin_name: e.target.value })} /></div><div className="space-y-1"><Label>E-mail de acesso</Label><Input type="email" value={companyForm.admin_email} disabled={!!editing} onChange={(e) => setCompanyForm({ ...companyForm, admin_email: e.target.value })} /></div>{!editing && <div className="space-y-1 sm:col-span-2"><Label>Senha inicial (mínimo 12 caracteres)</Label><Input type="password" value={companyForm.admin_password} onChange={(e) => setCompanyForm({ ...companyForm, admin_password: e.target.value })} minLength={12} /></div>}<div className="space-y-1 sm:col-span-2"><Label>Fuso horário</Label><Input value={companyForm.timezone} onChange={(e) => setCompanyForm({ ...companyForm, timezone: e.target.value })} /></div></div><DialogFooter><Button variant="outline" onClick={() => setCompanyOpen(false)}>Cancelar</Button><Button disabled={saveCompany.isPending || companyForm.name.trim().length < 2 || (!editing && (companyForm.admin_name.trim().length < 2 || !companyForm.admin_email.includes("@") || companyForm.admin_password.length < 12))} onClick={() => saveCompany.mutate()}>{editing ? "Salvar" : "Criar empresa"}</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={planOpen} onOpenChange={setPlanOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{editingPlan ? "Editar plano" : "Criar plano"}</DialogTitle><DialogDescription>O plano comercial define o limite, o preço e as funcionalidades; o porte empresarial é calculado separadamente.</DialogDescription></DialogHeader><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-1.5 sm:col-span-2"><Label>Nome</Label><Input value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="Essencial" /></div><div className="space-y-1.5 sm:col-span-2"><Label>Limite de funcionários ativos (vazio = sem limite)</Label><Input type="number" min="1" value={planForm.employee_limit} onChange={(e) => setPlanForm({ ...planForm, employee_limit: e.target.value })} /></div><div className="space-y-1.5 sm:col-span-2"><Label>Mensalidade (R$)</Label><Input type="number" min="0" step="0.01" value={planForm.monthly_price} onChange={(e) => setPlanForm({ ...planForm, monthly_price: e.target.value })} /></div><div className="space-y-1.5 sm:col-span-2"><Label>Funcionalidades (uma por linha)</Label><textarea className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={planForm.features} onChange={(e) => setPlanForm({ ...planForm, features: e.target.value })} /></div><label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={planForm.active} onChange={(e) => setPlanForm({ ...planForm, active: e.target.checked })} /> Disponível</label></div><DialogFooter><Button variant="outline" onClick={() => setPlanOpen(false)}>Cancelar</Button><Button disabled={savePlan.isPending || planForm.name.trim().length < 2} onClick={() => savePlan.mutate()}>Salvar plano</Button></DialogFooter></DialogContent></Dialog>
  </AppShell>;
}


