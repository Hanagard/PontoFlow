# Manual de utilização — PontoFlow

Este manual explica como usar o PontoFlow no dia a dia da empresa: registrar o ponto, acompanhar a equipe, aprovar correções e emitir relatórios.

Ele cobre os perfis **funcionário**, **gestor** e **administrador da empresa**. A administração do PontoFlow (painel SaaS, planos e cadastro de empresas) não faz parte deste manual.

---

## 1. Perfis de acesso

| Perfil | Para quem | O que pode fazer |
|---|---|---|
| **Funcionário** | Quem bate o ponto | Registrar o ponto, ver o próprio espelho e o próprio banco de horas, pedir e cancelar correções. |
| **Gestor** | Liderança direta da equipe | Ver painel, alertas, funcionários, espelhos, banco de horas, relatórios, auditoria; aprovar ou rejeitar solicitações. |
| **Administrador da empresa** | Responsável pelo RH e pela conta | Tudo do gestor, mais: cadastrar e ativar/desativar funcionários, criar jornadas, configurar feriados e escalas, fechar e reabrir competências do banco de horas e editar os dados da empresa. |

O menu lateral mostra apenas as telas do seu perfil. O sistema também valida cada ação no servidor.

---

## 2. Acessar o sistema

1. Abra o endereço do sistema no navegador.
2. Na tela de login, informe **E-mail** e **Senha**.
3. Clique em **Entrar**.

Depois de entrar, você cai na sua tela inicial: **Registrar Ponto** (funcionário) ou **Painel Operacional** (gestor e administrador).

### Criar a conta da empresa

Se a empresa ainda não tem conta:

1. Na página inicial, clique em **Criar conta**.
2. Informe nome da empresa, seu nome, e-mail e uma senha de pelo menos 12 caracteres.
3. Confirme o e-mail pelo link enviado (quando o envio de e-mail está ativo).
4. Entre no sistema com o perfil de administrador.

### Alterar a senha

1. No rodapé do menu lateral (ou do menu no celular), clique em **Alterar senha**.
2. Informe a senha atual, a nova senha e a confirmação.
3. A nova senha precisa ter no mínimo 8 caracteres, com letras e números.

### Modo escuro

Clique em **Modo escuro** (ícone de lua) na barra lateral, no topo do celular ou na tela de login. O botão muda para **Modo claro** para voltar. O sistema guarda a sua escolha no navegador.

### Sair

Clique em **Sair** no rodapé do menu lateral. A sessão é encerrada na hora.

---

## 3. Primeiros passos do administrador

Na ordem sugerida:

1. **Empresa** — confira nome, CNPJ e fuso horário.
2. **Jornadas** — crie a jornada padrão (horário de entrada, intervalo, saída, tolerância e dias de trabalho).
3. **Funcionários** — cadastre cada pessoa e vincule uma jornada.
4. **Calendário** — importe os feriados nacionais e cadastre feriados estaduais e municipais.
5. **Equipe** — entregue o acesso a cada funcionário (veja abaixo).

### Cadastrar um funcionário

1. Abra **Funcionários** e clique em **Novo funcionário**.
2. Preencha nome completo, CPF, matrícula e, se quiser, e-mail, telefone, cargo, departamento, data de admissão e jornada.
3. Para dar acesso ao sistema, marque **Criar acesso ao sistema para este funcionário** e escolha o **Perfil de acesso** (Funcionário, Gestor ou Administrador da empresa).
4. Informe a senha inicial (mínimo 12 caracteres) e clique em **Cadastrar**. O login usa o e-mail informado.

Para tirar o acesso de alguém que saiu da empresa, use **Desativar** na linha do funcionário. O histórico de pontos é mantido.

### Criar uma jornada

1. Abra **Jornadas** e clique em **Nova jornada**.
2. Dê um nome (ex.: "Comercial 08:00 – 18:00").
3. Escolha o **Tipo de jornada**:
   - **Fixa** — dias da semana escolhidos na tela.
   - **12x36** — 1 dia de trabalho, 1 dia de folga.
   - **6x1** — 6 dias de trabalho, 1 dia de folga.
   - **5x2** — 5 dias de trabalho, 2 dias de folga.
4. Informe entrada, início e retorno do intervalo, saída e a **Tolerância de atraso** em minutos.
5. Nas escalas rotativas (12x36, 6x1, 5x2), informe o **Primeiro dia de trabalho do ciclo**. A escala avança a partir dessa data.
6. Clique em **Criar jornada**.

### Configurar feriados e escalas

Abra **Calendário**:

- **Feriados** — use **Importar feriados nacionais** para o ano escolhido ou **Novo feriado** para cadastrar feriados estaduais e municipais. Feriados nacionais, estaduais e municipais suspendem a jornada e o dia não conta como falta. Feriados facultativos mantêm a jornada prevista.
- **Escalas** — use **Atribuir escala** para dar a um funcionário uma jornada diferente por um período (férias, troca de turno, plantão). A escala com data dentro do período vale mais que a jornada do cadastro do funcionário. Deixe a data final em branco para valer até nova atribuição.

### Dados da empresa

Abra **Empresa** para alterar nome, CNPJ e fuso horário. A tela também mostra o total de funcionários, o porte calculado e o plano contratado. Toda alteração fica registrada na auditoria.

---

## 4. Área do funcionário

### Registrar o ponto

Abra **Registrar Ponto**. A tela mostra o relógio oficial do servidor, a sua jornada e os registros de hoje.

1. Clique no botão **REGISTRAR PONTO**.
2. Confirme a marcação na janela que abre.

O sistema segue a ordem: **Entrada → Saída para Intervalo → Retorno do Intervalo → Saída**. O botão mostra qual será o próximo registro. Depois da saída, o botão muda para **JORNADA CONCLUÍDA**.

Regras importantes:

- O horário gravado é sempre o horário do servidor, no fuso da empresa.
- Cada marcação gera um comprovante com código.
- Uma marcação não pode ser editada nem apagada. Para corrigir, use uma solicitação de ajuste.
- A tela mostra o trabalhado e o previsto de hoje.

### Pedir correção de ponto

Use quando esquecer de registrar ou marcar no horário errado:

1. Abra **Minhas Solicitações** e clique em **Nova solicitação** (ou use **Solicitar correção** na tela de ponto ou no espelho).
2. Informe a **Data**, o **Horário solicitado**, o **Registro** (Entrada, Saída para Intervalo, Retorno do Intervalo ou Saída) e a **Justificativa** (mínimo 5 caracteres).
3. Clique em **Enviar solicitação**.

A solicitação fica **Pendente** até a gestão aprovar ou rejeitar. Você pode **Cancelar** enquanto estiver pendente. Quando aprovada, o ponto é corrigido e o valor anterior fica na auditoria.

### Ver o espelho de ponto

Abra **Espelho de Ponto** para ver os seus dias no período.

- Escolha **Início** e **Fim** e, se quiser, filtre por **Status** (Completa, Incompleta, Falta, Justificada, Feriado, Folga).
- Os cartões do topo mostram Trabalhado, Previsto, Saldo, Horas extras, Atrasos e Faltas.
- Use **PDF**, **XLSX** ou **CSV** para baixar o espelho.

### Banco de horas

Abra **Banco de Horas** para ver o saldo acumulado por mês (competência).

- Escolha o período: últimos 3, 6, 12 ou 24 meses.
- Cada linha mostra o saldo do mês e a situação: **Aberta** ou **Fechada**.
- Saldo positivo é "a receber"; saldo negativo é "a repor".

---

## 5. Área de gestão

### Painel Operacional

É a tela inicial do gestor e do administrador. Mostra a situação de hoje:

- Indicadores: ativos, presentes, em intervalo, ausentes, atrasados, incompletas, pendências e extras hoje.
- **Quadro do dia**: entrada, saída, trabalhado, atraso e situação de cada funcionário.
- **Alertas de pendência**, **Solicitações pendentes** e **Resumo do dia**.

A tela se atualiza sozinha a cada minuto.

### Alertas de pendência

Abra **Alertas** para ver todas as pendências do dia, separadas em **Precisam de ação hoje** (urgentes) e **Acompanhar**. O número de pendências também aparece ao lado do item no menu.

### Solicitações de ajuste

Abra **Solicitações** (no menu, “Solicitações”) para analisar os pedidos da equipe.

1. Escolha a aba **Pendentes**, **Aprovadas** ou **Rejeitadas**.
2. Em cada cartão, veja quem pediu, a data, o horário pedido, o horário anterior e a justificativa.
3. Escreva uma **Observação** (opcional) e clique em **Aprovar** ou **Rejeitar**.

Aprovar corrige o ponto na hora. As duas ações ficam na auditoria.

### Funcionários (visão do gestor)

O gestor consulta a lista e usa a busca por nome ou matrícula. Só o administrador cadastra, edita e ativa/desativa funcionários.

### Espelho de Ponto da equipe

1. Abra **Espelho de Ponto**, escolha **Início**, **Fim** e o **Funcionário**.
2. Filtre por **Status** se precisar.
3. Baixe em **PDF**, **XLSX** ou **CSV**.

Os mesmos cartões de totais (trabalhado, previsto, saldo, extras, atrasos e faltas) aparecem para o funcionário selecionado.

### Banco de Horas da equipe

Abra **Banco de Horas**. Há duas abas:

- **Quadro da equipe** — mostra, por funcionário, o saldo do período escolhido, o acumulado, o valor a compensar, a direção (a receber, a repor ou zerado) e quantos meses estão fechados.
- **Extrato individual** — mostra um mês por linha para o funcionário selecionado, com trabalhado, previsto, saldo do mês, extras, faltas e situação.

#### Fechar e reabrir uma competência (somente administrador)

Fechar um mês congela o saldo. Alterações posteriores em registros antigos não mudam o valor fechado.

1. Na aba **Extrato individual**, selecione o funcionário (ou deixe "Selecionar…" para fechar para todos os ativos).
2. Na linha do mês, clique em **Fechar**.
3. Confirme na janela.

Para desfazer, clique em **Reabrir** e confirme. O saldo volta a ser recalculado. Se o recálculo der valor diferente do fechado, a linha avisa **Recálculo difere do fechado**. Fechamentos e reaberturas ficam na auditoria.

### Relatórios

Abra **Relatórios** e escolha o **Tipo de relatório**:

- Espelho por período
- Relatório de atrasos
- Relatório de horas extras
- Relatório de faltas
- Relatório de pendências

Informe **Início** e **Fim**. A tabela mostra, por funcionário: trabalhado, previsto, saldo, extras, atrasos, faltas e pendências. Clique em **Exportar XLSX** para baixar a planilha.

### Auditoria

Abra **Auditoria** para ver a trilha de ações da empresa: data e hora, ação, responsável, recurso alterado, valor antes e depois, e endereço IP. Os eventos são gravados pelo servidor e não podem ser editados nem excluídos pelo sistema.

---

## 6. Perguntas frequentes

**O relógio do sistema está diferente do meu computador.**
O registro usa o horário do servidor, no fuso configurado em **Empresa**. O relógio da tela é sincronizado com o servidor.

**Esqueci de registrar a saída. O que faço?**
Peça uma correção em **Minhas Solicitações**. O gestor ou administrador precisa aprovar.

**Posso bater o ponto duas vezes seguidas do mesmo tipo?**
Não. O sistema segue a ordem entrada, intervalo, retorno e saída. Se marcou errado, peça correção.

**Por que meu dia aparece como "Incompleta"?**
Faltou uma marcação no dia (por exemplo, a saída). O dia fica pendente até a correção ser aprovada.

**O que conta como falta?**
Dia útil com jornada prevista e sem registros nem justificativa aprovada. Feriados e folgas não contam como falta.

**Quem aprova as solicitações?**
Gestor e administrador da empresa.

**Quem fecha o banco de horas?**
Somente o administrador da empresa.

**O plano contratado bloqueia telas?**
Hoje não. Todos os recursos estão liberados. O plano aparece na tela **Empresa** e é gerido pela administração do PontoFlow.

---

## 7. Glossário

| Termo | Significado |
|---|---|
| **Competência** | O mês de referência do banco de horas (ex.: 12/2026). |
| **Espelho de ponto** | Relatório dia a dia com horários, totais e saldo do período. |
| **Feriado facultativo** | Ponto facultativo: a jornada prevista continua valendo. |
| **Jornada** | Horário previsto de trabalho e intervalo, com tolerância e dias úteis. |
| **Escala rotativa** | Jornada que alterna dias de trabalho e folga (12x36, 6x1, 5x2). |
| **Saldo** | Horas trabalhadas menos horas previstas no período. |
| **Solicitação de ajuste** | Pedido de correção de um registro de ponto, com justificativa e aprovação. |
| **Trilha de auditoria** | Registro permanente de quem fez cada alteração e quando. |
