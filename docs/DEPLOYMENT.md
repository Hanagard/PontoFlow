# Deploy — PontoFlow

## Componentes

| Serviço | Porta | Processo |
|---|---|---|
| frontend (Vite/React) | 3000 | `yarn dev` (dev) / build estático servido pelo mesmo origin (prod) |
| backend (FastAPI) | 8001 | `uvicorn server:app --host 0.0.0.0 --port 8001` |
| MongoDB | 27017 | `mongod` |

No pod de desenvolvimento os três rodam sob **supervisor**:

```bash
sudo supervisorctl status frontend backend mongodb
sudo supervisorctl restart frontend backend     # só após mudar .env, requirements.txt ou vite.config.ts
```

## Variáveis de ambiente

Copie `backend/.env.example` para `backend/.env` e preencha:

| Variável | Significado |
|---|---|
| `MONGO_URL` | string de conexão do MongoDB |
| `DB_NAME` | nome do banco |
| `CORS_ORIGINS` | origens permitidas, separadas por vírgula (**não** use `*` em produção) |
| `TRUSTED_PROXY_IPS` | IPs/CIDRs dos proxies que podem informar `X-Forwarded-For`; padrão confia só em loopback |
| `SESSION_SECRET` | segredo HS256 da sessão (≥32 caracteres aleatórios) |
| `APP_TZ` | fuso padrão da plataforma (`America/Belem`) |

Gere o segredo com `python -c "import secrets; print(secrets.token_hex(32))"`.
`backend/.env` **nunca** vai para o repositório.

## Instalação local

```bash
# backend
cd backend && pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# frontend
cd frontend && yarn install && yarn dev
```

## Build de produção

```bash
cd frontend && yarn build        # gera dist/
cd backend && uvicorn server:app --host 0.0.0.0 --port 8001
```

Sirva `frontend/dist` e o backend **sob o mesmo domínio**, com `/api/*` roteado para a porta 8001. Como o frontend usa apenas caminhos relativos, nada precisa ser reconfigurado no cliente. Em origem única, ajuste também:

1. `CORS_ORIGINS` para o domínio real;
2. `APP_ENV=production`; isso ativa `Secure` no cookie e exige origens CORS HTTPS exatas durante a inicialização.

## Publicação em container

O repositório inclui `Dockerfile` e `render.yaml` para publicar frontend e API no mesmo serviço web do Render. A imagem compila o frontend e o FastAPI serve os arquivos compilados, mantendo `/api/*` no mesmo domínio. O banco continua no MongoDB Atlas; ele precisa aceitar conexões de saída do serviço de hospedagem.

No Render, crie o serviço com o blueprint e configure `MONGO_URL` com a URI do MongoDB Atlas. O blueprint gera `SESSION_SECRET`; `CORS_ORIGINS` deve ser a origem HTTPS exata do serviço (quando não for preenchida, o backend usa `RENDER_EXTERNAL_URL`). Não inclua credenciais no GitHub. Faça backup e use um cluster MongoDB persistente antes de cadastrar dados de clientes.

O mesmo container publica a página institucional e a rota `/orcamento`. Os pedidos de orçamento são salvos em `saas_quote_requests` e aparecem na aba **Orçamentos** do painel do super administrador.

## Primeiro acesso

Sem dados, crie a empresa e o primeiro administrador por `POST /api/auth/signup`. Para avaliar com dados de exemplo:

```bash
cd /app/backend && python seed.py   # idempotente; recria só a empresa de demonstração
```

## Verificações antes de publicar

```bash
cd /app/backend  && python -c 'import server' && pytest
cd /app/frontend && yarn typecheck && yarn lint && yarn build
```

## Observabilidade

Logs: `/var/log/supervisor/backend.err.log`, `backend.out.log`, `frontend.err.log`. O handler global de erros registra o traceback completo no log e devolve mensagem neutra ao usuário.

## Backup

Os dados vivem no MongoDB: use `mongodump`/`mongorestore` do banco indicado em `DB_NAME`. As coleções `audit_logs`, `rep_p_events`, `time_records`, `time_adjustment_requests` e `aej_movements` são necessárias para trilha e reconstrução da jornada e devem ser incluídas em toda rotina de backup.

## Segurança obrigatória em produção

- Defina `APP_ENV=production`.
- Defina `SESSION_SECRET` com pelo menos 64 caracteres aleatórios; o backend rejeita segredo ausente/fraco em produção.
- Defina `CORS_ORIGINS` com as origens HTTPS exatas do aplicativo; não use `*`.
- Configure `TRUSTED_PROXY_IPS` com os endereços/CIDRs dos proxies reversos. O backend ignora `X-Forwarded-For` enviado por outras origens.
- O cookie `pf_session` passa a usar `Secure` automaticamente em produção.
- Não envie `backend/.env`, `frontend/.env`, credenciais de demonstração ou `node_modules` no pacote de produção.
- `VITE_DEMO_MODE` deve permanecer `false` em produção.
- Execute `python seed.py` somente em ambiente de demonstração/teste controlado.



## Render e MongoDB Atlas
Configure PUBLIC_APP_URL, SMTP e SUPER_ADMIN_BOOTSTRAP_TOKEN no Render antes de abrir cadastro público. Use token temporário aleatório com pelo menos 32 caracteres e remova-o depois de criar o primeiro super admin. O serviço valida conectividade MongoDB no startup e expõe /api/health/ready.


## Gestão da empresa e faixas de planos
Administradores da empresa acessam a aba Empresa para editar nome, CNPJ e fuso horário. O vínculo do plano e a ativação/desativação continuam sob controle do super admin. Faixas de planos ativas não podem se sobrepor, e o sistema recusa vincular uma faixa cujo limite máximo seja menor que a equipe ativa.

No cadastro público, contas e empresas pendentes expiram automaticamente após 24 horas; reenvio de confirmação renova esse prazo. Pedidos de orçamento são removidos após 180 dias pelo TTL do MongoDB.
