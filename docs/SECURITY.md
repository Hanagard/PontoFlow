# Segurança — PontoFlow

## Autenticação

- Senhas apenas como hash **bcrypt** (`passlib`); nenhum endpoint retorna hash ou senha.
- Sessão = **JWT HS256 em cookie httpOnly** (`pf_session`, `SameSite=Lax`, TTL 7 dias), assinado com `SESSION_SECRET` lido de `backend/.env`. Nenhum token trafega no corpo da resposta nem é armazenado pelo frontend.
- `GET /api/auth/me` é a única fonte de verdade sobre identidade/papel.
- Logout limpa o cookie no servidor **e** o cache do react-query no cliente (`lib/session.ts::endSession`), evitando vazamento de dados entre contas no mesmo navegador.

## Autorização

- Enforcement no backend via dependências: `get_current_user` (401) e `require_roles(...)` (403).
- Apenas `super_admin` cria ou altera contas `super_admin`; nenhum usuário altera o próprio papel.
- O guard de rota do React é apenas navegação. Remover o guard no cliente não concede acesso a dado algum.
- `role` e `company_id` nunca são lidos do corpo/query: vêm do documento do usuário carregado pela sessão.

## Isolamento multiempresa

- Toda consulta inclui `company_id` da sessão (`lib/tenancy.scope`).
- `resolve_employee` força o `employee_id` da própria sessão quando o papel é `funcionario`, ignorando o id enviado pelo cliente.
- Acesso a recurso de outra empresa retorna `404` (não revela existência).
- Teste de regressão: `backend/tests/test_api.py::test_cross_company_data_is_invisible`.

## Proteção contra força bruta

- `POST /auth/login`: 8 tentativas por e-mail+IP e 30 por IP em janela de 5 minutos → `429`.
- `POST /auth/signup`: 5 criações por IP por hora → `429`.
- Mensagem idêntica para e-mail inexistente e senha errada (sem enumeração de contas).
- Tentativa falha em conta existente gera evento `LOGIN_FALHA` na auditoria.
- Política de senha (cadastro, criação de usuário, acesso de funcionário e troca): mínimo 8 caracteres, com letras e números.
- `POST /auth/change-password` exige a senha atual, audita `SENHA_ALTERADA` e renova o cookie de sessão.

## Validação de entrada

- Pydantic v2 valida tipo/tamanho antes do handler (`422` automático).
- Validações de domínio no servidor: CPF com dígitos verificadores, `HH:MM`, datas ISO, período máximo de 180 dias, dias da semana 0–6, relações entre entidades (jornada/funcionário pertencem à empresa).
- MongoDB com motor usa documentos BSON parametrizados — não há concatenação de query (classe de risco equivalente a SQL injection não se aplica), e nenhum operador vindo do cliente é interpolado em filtro.

## Dados sensíveis e privacidade (LGPD, §20)

- CPF é armazenado apenas em dígitos e **nunca** retornado inteiro: `EmployeeOut.cpf` e `cpf_masked` trazem `***.982.***-25`.
- Auditoria registra o CPF já mascarado.
- Localização, selfie e biometria **não** estão implementadas. Os campos de GPS existem em `time_records` mas nenhum fluxo os exige; ativar depende de política de consentimento, retenção e controle de acesso ainda não construída.
- Logs não registram senha, hash nem CPF completo.

## Headers e CORS

- Middleware adiciona `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(self)`, `Strict-Transport-Security` em produção e `Cache-Control: no-store` nas rotas de autenticação, espelho e relatórios.
- Buscas por texto escapam metacaracteres de regex (`re.escape`) e limitam o tamanho do termo.
- CORS vem de `CORS_ORIGINS` no `.env` com `allow_credentials=True`. **Em produção, substitua `*` pelo domínio exato** — curinga com credenciais deve ser restringido antes do go-live.

## Tratamento de erros (§25)

Handler global em `server.py` converte exceção não tratada em `500 {"detail": "Erro interno. Tente novamente em instantes."}`; o traceback fica só no log do servidor. No frontend, `errorMessage()` exibe o `detail` do backend — nunca um stack trace.

## Segredos

- `SESSION_SECRET`, `MONGO_URL`, `DB_NAME`, `CORS_ORIGINS`, `APP_TZ` ficam em `backend/.env`, lidos via `os.environ`. Modelo em `.env.example`.
- `TRUST_PROXY_HEADERS` (padrão `false`): só habilite atrás de um proxy reverso confiável. Sem isso o `X-Forwarded-For` é ignorado, para que o cliente não contorne o rate limit trocando o header.
- Nenhum segredo no frontend: o cliente só conhece caminhos relativos `/api`.

## Pendências conhecidas para produção

1. Restringir `CORS_ORIGINS` ao domínio real e marcar o cookie como `secure` quando servido exclusivamente por HTTPS (`lib/security.session_cookie_kwargs`).
2. Rate limit atual é em memória do processo — mover para Redis ao escalar horizontalmente.
3. Rotação de `SESSION_SECRET` invalida todas as sessões (comportamento esperado, documentar na operação).


## Cadastro público, abuso e proxies
- O cadastro exige senha de pelo menos 12 caracteres e confirmação por e-mail antes da ativação.
- Cadastro, reenvio de confirmação, login e orçamento usam limites persistidos no MongoDB com expiração automática.
- O cabeçalho X-Forwarded-For só é considerado quando o processo detecta o ambiente Render; nos demais ambientes usa o IP do socket.
- A prontidão /api/health/ready depende de ping ao MongoDB. A inicialização falha se o banco ou índices obrigatórios não estiverem disponíveis.
- O primeiro super admin é criado uma única vez em /configurar-super-admin, usando token temporário configurado no Render. Remova esse token do ambiente após o uso.


## Separação de responsabilidades da empresa
- Administradores podem consultar e editar apenas nome, CNPJ e fuso horário da própria empresa na rota /api/company/me.
- O plano e o status da empresa são visíveis, mas apenas o super admin pode alterá-los.
- Desativar uma empresa bloqueia novos logins e invalida o acesso autenticado à API em chamadas subsequentes.
- Todas as senhas criadas pelo cadastro, painel SaaS e cadastro de funcionário exigem no mínimo 12 caracteres.
