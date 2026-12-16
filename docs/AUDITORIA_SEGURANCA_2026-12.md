# Auditoria de segurança — PontoFlow (dez/2026)

Este documento registra a auditoria de segurança do repositório `Hanagard/PontoFlow`, as correções aplicadas neste branch e as pendências que continuam abertas. A referência de controles é o playbook "SaaS Strategic Partner Security" (5 documentos: regras de segurança, autenticação e acesso, dados, mapa de ameaças e checklist de lançamento).

## Escopo e método

- **Análise estática** do código do backend (FastAPI, MongoDB/motor) e do frontend (React + Vite), incluindo rotas, dependências de autorização, auditoria, exportações, seed e tela de login.
- **Documentação conferida** contra o código: `docs/SECURITY.md`, `README.md` e `.env.example`.
- **Dependências:** `pip-audit` sobre `backend/requirements.txt`.
- **Não executado neste ambiente:** a suíte de integração depende de MongoDB e uvicorn em execução, e o banco não estava disponível. Os testes novos e os existentes **precisam ser rodados** antes do merge (ver "Como validar").
- Não houve teste de penetração nem análise jurídica (LGPD). Este documento é técnico.

## Resumo dos achados

| ID | Severidade | Achado | Status neste branch |
|---|---|---|---|
| 1 | Crítico | Admin podia se promover (ou promover outro usuário) a `super_admin` e ler dados de todas as empresas | **Corrigido** |
| 2 | Alto | Gestor/admin podia aprovar o próprio ajuste de ponto | **Corrigido** |
| 3 | Alto | Limite de tentativas de login contornável com `X-Forwarded-For` forjado | **Corrigido** |
| 4 | Alto | Senha de demonstração fixa no código, no seed e no bundle do frontend | **Corrigido** (ver ressalva) |
| 5 | Médio | Dependências com vulnerabilidades conhecidas e pacote não usado | **Parcial** |
| 6 | Médio | Sessão de 7 dias sem inatividade; logout não invalida o token | Pendente |
| 7 | Médio | Senha mínima de 6 caracteres; sem MFA para administradores | Pendente |
| 8 | Médio | Gestor pode cancelar solicitação de qualquer funcionário da empresa | Pendente (decisão de produto) |
| 9 | Médio | Sem HSTS e sem Content-Security-Policy | Pendente |
| 10 | Baixo | Retenção de dados não definida; campos de GPS sem uso; exportação CSV sem escape | Pendente |

## Correções aplicadas

### 1. Escalonamento de privilégio (crítico)

**Problema.** `PATCH /api/users/{id}` aceitava `role: "super_admin"` sem a checagem que `POST /api/users` já fazia. Um admin podia promover a si mesmo. Como as rotas de `saas.py`, como `list_employees`, não filtram por empresa quando `company_id` não é enviado, um super_admin lê dados de todos os tenants. Isso contradizia a seção "Isolamento multiempresa" de `SECURITY.md`, e nenhum teste cobria o caso.

**Correção** (`backend/routers/users.py`, `update_user`):
- Só `super_admin` pode conceder o papel `super_admin`.
- Só `super_admin` pode alterar um usuário que já é `super_admin` (inclusive desativá-lo).

**Testes:** `test_admin_cannot_grant_super_admin_role`, `test_admin_cannot_promote_himself_to_super_admin`, `test_admin_cannot_deactivate_super_admin`.

### 2. Autoaprovação de ajuste de ponto (alto)

**Problema.** A solicitação de ajuste usa o próprio funcionário do usuário. Nada impedia que o mesmo gestor ou admin aprovasse a solicitação, o que alterava o registro de ponto sem segundo olhar.

**Correção** (`backend/routers/adjustments.py`, `decide_request`): quem criou a solicitação (`created_by`) ou é o próprio funcionário dela não pode aprovar nem rejeitar. Retorna `403`.

**Impacto esperado:** um gestor que hoje aprova o próprio ajuste passa a receber `403`. Esse comportamento é intencional. Ajustes precisam ser decididos por outra pessoa.

**Teste:** `test_gestor_cannot_decide_own_adjustment_request`.

### 3. X-Forwarded-For forjado (alto)

**Problema.** `client_ip` lia `X-Forwarded-For` sempre, sem confiar em um proxy. O limite de login usa a chave `email|IP`, então cada tentativa com um cabeçalho diferente abria um balde novo. O mesmo IP forjado entrava na trilha de auditoria (`LOGIN_FALHA`).

**Correção** (`backend/lib/security.py`, `client_ip`): o cabeçalho só é usado quando o IP de conexão está em `TRUSTED_PROXY_IPS` (variável de ambiente, lista separada por vírgula). Caso contrário, vale o IP de conexão.

**Atenção à implantação.** Atrás de um proxy reverso, **defina `TRUSTED_PROXY_IPS`** com o IP do proxy. Sem isso, todos os usuários passam pelo mesmo IP do proxy, e oito falhas de qualquer pessoa bloqueiam o login de todas as outras por cinco minutos.

**Teste:** `test_forged_forwarded_for_does_not_bypass_login_rate_limit`.

### 4. Senha de demonstração fixa (alto)

**Problema.** `seed.py` e `Login.tsx` tinham `Ponto@2026` no código. Como o repositório é público, qualquer conta de demonstração que chegasse a um ambiente real ficava com credencial conhecida. O seed também não tinha nenhuma barreira para produção, e a constante ia para o bundle mesmo com `VITE_DEMO_MODE=false`.

**Correção:**
- `backend/seed.py`: a senha vem de `SEED_PASSWORD`, com `Ponto@2026` como padrão de desenvolvimento. O seed recusa rodar com `APP_ENV=production`.
- `frontend/src/pages/Login.tsx`: a senha vem de `VITE_DEMO_PASSWORD`. Sem ela, o acesso rápido mostra erro em vez de usar uma senha embutida.
- `frontend/.env.example`: inclui `VITE_DEMO_PASSWORD` vazio.

**Ressalva.** O padrão `Ponto@2026` continua no código para não quebrar o ambiente de desenvolvimento e a suíte existente. O bloqueio em produção cobre o seed, mas **a senha padrão continua pública**. Em qualquer ambiente com dados reais, a senha de todos os usuários do seed deve ser trocada, ou as contas removidas.

**Teste:** não há teste automatizado para o seed. Verifique manualmente com `APP_ENV=production python seed.py`, que deve sair com a mensagem de bloqueio.

### 5. Dependências (médio, parcial)

`pip-audit` encontrou 8 vulnerabilidades em 3 pacotes:

- `pymongo 4.17.0`: atualizado para `4.18.3`, que corrige os advisories listados (PYSEC-2026-4294/4295/4296/4297 e CVE-2026-106435).
- `python-jose 3.5.0` (e `ecdsa`, sua dependência): **removido**. Não há nenhum `import jose` no backend, e o autenticador real é `pyjwt`.
- `ecdsa 0.19.2`: sai junto com o jose.

**Pendente:** o `requirements.txt` ainda traz bibliotecas sem uso no backend (`boto3`, `pandas`, `numpy`, `openpyxl`, `requests-oauthlib`, `typer`, `jq`) e ferramentas de desenvolvimento (`black`, `flake8`, `mypy`, `pytest`). Elas aumentam a superfície de ataque e devem ir para um arquivo separado de desenvolvimento. O `npm audit` não gerou resultado conclusivo; rode `yarn audit` localmente.

## Pendências (não tratadas neste branch)

- **Sessão (item 6).** Falta tempo de inatividade (o playbook sugere cerca de 30 minutos) e revogação real no logout. Uma opção simples é um campo `session_version` no usuário, incrementado no logout e na desativação, e checado em `get_current_user`.
- **Senha e MFA (item 7).** Subir a senha mínima para 8 caracteres em `UserCreate` e `SignupIn`, e exigir MFA para os perfis `admin` e `super_admin`.
- **Cancelamento por gestor (item 8).** Hoje `cancel_request` só restringe o perfil `funcionario`. Definir se gestor pode cancelar solicitações de qualquer funcionário ou apenas as que ele mesmo criou.
- **Headers (item 9).** Adicionar `Strict-Transport-Security` (no proxy, em produção) e uma `Content-Security-Policy` adequada ao frontend.
- **Dados (item 10).** Definir prazo de retenção dos registros de ponto (verificar a Portaria 671/2021 do MTE e a legislação trabalhista aplicável). Remover ou documentar os campos de GPS que existem em `time_records` sem uso. Escapar células da exportação CSV que começam com `=`, `+`, `-` ou `@`.
- **Mapa de ameaças.** Criar `docs/AMEACAS.md` com o mapa de ameaças do playbook (login, cadastro de profissionais, ajustes, exportações e painel administrativo).
- **Limite de login em memória.** Já documentado em `SECURITY.md`. Migrar para Redis antes de escalar horizontalmente.
- **Histórico git.** Uma busca por padrões comuns não encontrou segredos, mas vale rodar `gitleaks` no histórico completo antes de publicar qualquer nova versão.

## Como validar

Backend, com MongoDB disponível e `backend/.env` preenchido:

```bash
cd backend
pip install -r requirements.txt
SEED_PASSWORD='uma-senha-de-teste' python seed.py
uvicorn server:app --port 8001 &
SEED_PASSWORD='uma-senha-de-teste' pytest tests/test_auditoria_2026.py tests/test_api.py -n 0
```

Se o seed rodou sem `SEED_PASSWORD`, a senha é `Ponto@2026` e os testes funcionam sem a variável.

Frontend:

```bash
cd frontend
yarn install
yarn typecheck
yarn lint
```

Para o ambiente de demonstração, defina `VITE_DEMO_MODE=true` e `VITE_DEMO_PASSWORD` antes de rodar `yarn dev`.

Verificação manual do bloqueio do seed:

```bash
APP_ENV=production python seed.py   # deve encerrar com "seed.py não pode rodar com APP_ENV=production."
```

## Status dos documentos do playbook

| Documento | Situação após este branch |
|---|---|
| 01 Regras de segurança | Melhorou (XFF e dependências). Faltam HSTS e CSP. |
| 02 Autenticação e acesso | Escalonamento e autoaprovação corrigidos. Faltam inatividade de sessão, logout com revogação e MFA. |
| 03 Dados | Sem mudança. Falta retenção e tratamento do GPS residual. |
| 04 Mapa de ameaças | Continua ausente. Ver pendência acima. |
| 05 Checklist de lançamento | **Ainda não atende** para clientes reais. Itens 6 a 10 precisam de tratamento e de testes de aceitação. |

## Limitações desta auditoria

Esta análise é estática e não foi acompanhada de execução. Os testes novos e os existentes não foram rodados neste ambiente porque não havia MongoDB. Antes de qualquer lançamento, rode a suíte completa, faça teste manual dos fluxos de perfil e de ajuste, e considere uma revisão externa.
