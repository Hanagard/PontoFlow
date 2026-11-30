# PontoFlow — painel comercial e cadastro de clientes

## Objetivo
Adicionar à aplicação existente uma área de administração SaaS, restrita ao perfil `super_admin`. Manter o painel operacional atual em `/painel`. A nova página `/admin` apresenta o dashboard comercial e permite cadastrar empresas e colaboradores comerciais (não confundir estes últimos com empregados das empresas na folha de ponto).

## Navegação e rotas
- Adicionar item "Visão geral" (ícone LayoutDashboard) para super_admin, apontando para `/admin`.
- Adicionar "Empresas" para super_admin, apontando para `/empresas`.
- `/` de super_admin redireciona a `/admin`; demais perfis seguem comportamento existente.
- Guardar ambas rotas com allow=["super_admin"] no React e validar o mesmo papel em todas as rotas da API.
- Nunca expor listagem/cadastro de tenants a admin, gestor ou funcionário.

## Dashboard comercial (/admin)
Visual alinhado ao PontoFlow inicial: sidebar escura e acentos verde-água existentes, cartões claros, tipografia Plus Jakarta Sans, responsivo.
- Cabeçalho "Visão geral" com data e botão "Nova empresa".
- KPIs carregados do backend: total de empresas ativas, colaboradores ativos, receita mensal recorrente (MRR), empresas em implantação / inativas.
- Gráfico simples da quantidade de novas empresas por mês nos últimos 6 meses (Recharts já está instalado).
- Lista das empresas recentes com nome, plano, empregados ativos, mensalidade e status; link para detalhes.
- Estados de carregamento, erro e lista vazia; dados nunca mockados em produção.

## Empresas (/empresas)
Tabela pesquisável e responsiva com razão social/nome, CNPJ, contato, plano, empregados ativos/limite, mensalidade, status e criado em. Ação de criar/editar empresa. Exibir aviso quando a quantidade de empregados ultrapassar o limite contratado; não suspender marcação de ponto automaticamente.

### Cadastro separado
1. "Dados da empresa": nome, CNPJ, e-mail e telefone de contato, fuso horário, status e notas internas.
2. "Plano": plano contratado, limite incluso, valor mensal negociado, data de início, situação (teste/ativa/inadimplente/cancelada).
3. "Responsável pela conta": nome, e-mail, papel (admin da empresa) e senha inicial; criar user vinculado à empresa, usando hash bcrypt e fluxo de sessão atual.
4. "Colaboradores": funcionário é cadastrado posteriormente dentro do tenant via fluxo existente `/funcionarios`. Nesta administração SaaS oferecer contador/lista de empregados ativos por tenant, não copiar nem misturar os registros de ponto. Incluir botão/link para detalhar a empresa e seus empregados. Sem senha ou CPF no dashboard comercial.

## Planos e faixas iniciais
Plano é global e o preço varia por intervalo inclusivo de empregados ativos (empregados desativados não entram na contagem). Tabela editável pelo super_admin, em reais por mês:
- Essencial: 0–10 empregados — R$ 99,00/mês
- Essencial: 11–25 — R$ 179,00/mês
- Crescimento: 26–50 — R$ 299,00/mês
- Crescimento: 51–100 — R$ 499,00/mês
- Corporativo: 101–200 — R$ 799,00/mês
- Corporativo: acima de 200 — preço personalizado (null), exigir valor negociado antes de ativar o contrato.
Preço em centavos inteiros (BRL), sem float. Valor de contrato é snapshot no cadastro/alteração; mudança futura da tabela de preço não altera contratos existentes. Mostrar explicitamente no editor que estes são valores de lançamento sugeridos e editáveis.

## Modelo de dados
Manter `companies` como tenant operacional. Adicionar coleção `saas_subscriptions` (um registro atual por tenant), `saas_plans` (faixas globais) e `saas_events` append-only para auditoria comercial, ou outra separação documentada. Campos de assinatura: id, company_id único, plan_name, employee_limit, monthly_price_cents nullable, billing_status (trial/active/past_due/cancelled), starts_at, notes, updated_at, updated_by. Dados adicionais da empresa podem ser opcionais em documento company sem quebrar signup existente. Criar índices company_id/created_at e unicidade por company_id. Eventos nunca guardar senha, hash, CPF ou outros dados pessoais desnecessários.

## API
Router isolado `backend/routers/saas.py`, protegido com Depends(require_roles("super_admin")):
- GET `/saas/dashboard`: KPIs e série mensal de 6 meses calculados das coleções.
- GET `/saas/companies?search=&status=&limit=&offset=`: lista paginada + empregados ativos contados em employees pelo company_id.
- POST `/saas/companies`: cria tenant, primeiro admin de empresa, subscription e evento de auditoria. Validar e-mail global único, CNPJ normalizado quando fornecido, campos e faixa; usar bcrypt; sem gerar empresa órfã em falha (rollback compensatório ou transação quando suportada, documentar).
- PATCH `/saas/companies/{company_id}`: atualiza cadastro comercial e snapshot de assinatura, registra evento append-only.
- GET `/saas/plans`, PATCH `/saas/plans/{plan_id}`: obter/editar faixas de preço e limites; valores em centavos e intervalos sem sobreposição.
- GET `/saas/companies/{company_id}/employees`: apenas dados mínimos para gestão SaaS (nome, matrícula, departamento, status e contratação), paginados; nunca CPF/e-mail pessoal por padrão.
Auditar todas as operações com ator super_admin e nunca aceitar company_id fornecido para escopo operacional de usuário comum. Signup público atual continua compatível.

## Frontend
Criar `frontend/src/pages/SaasDashboard.tsx`, `Empresas.tsx` e formulário/componentes reutilizando shadcn/ui, React Query e apiGet/apiPost/apiPatch existentes. Adicionar interfaces em `lib/types.ts`; adicionar links no `AppShell` apenas para super_admin; adicionar rotas protegidas em `App.tsx`. Botão "Novo plano" não necessário: editar tabela de faixas existente é suficiente. Formatação `Intl.NumberFormat("pt-BR", {style:"currency",currency:"BRL"})`.

## Migração e compatibilidade
No seed de demonstração (somente ambiente dev), inserir planos idempotentes e uma assinatura demonstrativa. Registros existentes em companies sem subscription devem aparecer como "sem plano" e nunca desaparecer. Signup atual segue funcional sem exigir plano até a operação de venda estar ativa. Não restringir marcação de ponto nesta entrega.

## Critérios de aceite
- Perfil não super_admin recebe 403 na API e não enxerga links/rotas.
- Super admin vê KPIs reais, pesquisa/pagina empresas, cadastra empresa com primeiro admin, edita status/plano e consulta empregados sem dados sensíveis desnecessários.
- Limites e preços em centavos; faixa aberta requer preço negociado; alteração de tabela não muda snapshot contratado.
- Empresa/usuário/assinatura associados com IDs corretos; signup atual preservado.
- Auditoria comercial append-only sem segredo.
- Loading, erro, vazio, validação, toast de sucesso/erro e layout mobile.
- Executar e corrigir `cd backend && pytest`, `cd frontend && yarn typecheck && yarn lint`; verificar build do frontend.
