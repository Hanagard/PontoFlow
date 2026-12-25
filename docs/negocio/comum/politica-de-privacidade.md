# Política de privacidade — PontoFlow

> **Minuta.** Documento em rascunho para revisão jurídica e de encarregado de proteção de dados (DPO). Não publique sem validação. Campos `[definir]` precisam ser preenchidos.

**Última atualização:** `[data]`

## 1. Papéis

- **Cliente (empresa contratante):** controlador dos dados pessoais de seus colaboradores e usuários.
- **PontoFlow (`[razão social]`, CNPJ `[CNPJ]`):** operador, que trata os dados conforme as instruções do Cliente e o contrato.

## 2. Dados tratados

| Titular | Dados | Finalidade |
|---|---|---|
| Colaborador | Nome, CPF, matrícula, e-mail, telefone, cargo, departamento, jornada, registros de ponto, justificativas de ajuste | Controle de ponto e jornada |
| Usuário do sistema | Nome, e-mail, perfil de acesso, data de acesso, IP e navegador (auditoria) | Acesso, segurança e auditoria |
| Empresa | Razão social, CNPJ, fuso horário | Identificação da conta |

Observações:

- O CPF é armazenado só em dígitos e aparece mascarado nas telas e relatórios.
- O sistema **não** coleta localização, imagem, selfie nem biometria.
- A trilha de auditoria guarda autor, ação, data, IP e valores anterior e posterior das alterações.

## 3. Base legal

- Execução de contrato e cumprimento de obrigação legal ou regulatória, para controle de jornada e guarda de registros.
- Legítimo interesse, para segurança e prevenção a fraude.
- Consentimento, quando necessário para finalidade específica.

## 4. Compartilhamento

Os dados ficam isolados por empresa. O PontoFlow não vende dados e só compartilha:

- com o próprio Cliente e seus usuários autorizados;
- com provedores de infraestrutura e hospedagem, sob contrato e necessidade;
- por ordem judicial ou autoridade competente.

Provedores atuais: `[definir: hospedagem e banco de dados]`.

## 5. Retenção

- Dados de ponto: pelo prazo necessário à finalidade, conforme o contrato e a legislação trabalhista aplicável. `[definir prazo]`
- Auditoria: pelo prazo de `[definir]`.
- Após o encerramento do contrato, os dados são devolvidos ou eliminados, conforme o contrato e a legislação.

## 6. Segurança

- Senhas só como hash bcrypt.
- Sessão em cookie httpOnly.
- Acesso por perfil, validado no servidor.
- Isolamento por empresa em toda consulta.
- Trilha de auditoria sem exclusão.

## 7. Direitos dos titulares

O titular pode pedir acesso, correção, portabilidade, informação sobre compartilhamento e eliminação, nos termos da LGPD. O pedido deve ser feito ao Cliente (controlador). O PontoFlow atende ao Cliente no prazo de `[definir]`.

## 8. Encarregado (DPO)

`[nome]` — `[e-mail]`

## 9. Incidentes

Em caso de incidente de segurança relevante, o PontoFlow comunica o Cliente em até `[definir]` após a confirmação, com descrição, dados afetados e medidas tomadas.

## 10. Alterações

Esta política pode mudar. Mudanças relevantes serão comunicadas com `[definir prazo, sugestão: 30 dias]` de antecedência.

## 11. Contato

`[e-mail de privacidade]`
