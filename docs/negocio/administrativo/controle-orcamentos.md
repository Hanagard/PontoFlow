# Controle de orçamentos

Uma planilha ou tabela para todo orçamento enviado ao cliente: licença vitalícia, manutenção anual e serviços avulsos (implantação, treinamento, personalizações, integrações). Um item por linha.

## Campos

| Coluna | Descrição |
|---|---|
| Número | Sequência do orçamento. |
| Data | Data de emissão. |
| Cliente | Razão social. |
| Tipo | Licença vitalícia, manutenção anual ou serviço avulso. |
| Descrição | O que está sendo orçado, em uma frase. |
| Escopo incluído | Itens cobertos (atualizações, suporte, hospedagem, implantação etc.). |
| Valor | Valor orçado. |
| Validade | Data limite do orçamento. |
| Status | Rascunho, enviado, aprovado, recusado ou vencido. |
| Aprovado por | Responsável interno pela aprovação. |
| Data de decisão | Data da resposta do cliente. |
| Contrato vinculado | Número ou data do contrato. |
| Observações | Condições, parcelas, histórico. |

## Como usar

1. **Comercial** pede o orçamento com os dados do cliente: colaboradores, necessidade, prazo.
2. **Administrativo** registra a linha como *rascunho*, define valor e escopo e envia para aprovação.
3. Aprovado internamente, o orçamento vai para o cliente como *enviado*, com validade.
4. O cliente responde: *aprovado* ou *recusado*. Sem resposta até a validade: *vencido*.
5. Aprovado: anexar ao contrato e lançar no controle de clientes (manutenção anual) ou na cobrança (licença).
6. **Nunca** iniciar serviço sem status *aprovado*.

## Regras específicas do Vitalício

- Licença e manutenção anual são linhas **separadas**. O cliente precisa ver cada valor e o que cada um cobre.
- A manutenção anual pode ser cobrada todo ano. Registre a data de próxima cobrança e se o valor será renegociado ou reajustado.
- Orçamento de manutenção aprovado vale para o período indicado. O ano seguinte é um novo orçamento ou o valor previsto no contrato.
- Guarde o PDF ou e-mail do orçamento enviado.

## Modelo de orçamento de manutenção anual

| Item | Valor |
|---|---|
| Período coberto | `[data início]` a `[data fim]` |
| Atualizações do sistema | Incluído |
| Suporte técnico | `[incluído, conforme política]` |
| Hospedagem | `[incluído / à parte]` |
| Total anual | R$ `[valor]` |
| Validade do orçamento | `[data]` |
| Próxima renovação | `[data]` |
