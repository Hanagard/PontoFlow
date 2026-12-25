# Controle de clientes e contratos

Planilha única (pode ser uma aba de planilha ou tabela no sistema interno). Uma linha por contrato. Atualize sempre que houver assinatura, renovação, mudança de plano ou cancelamento.

## Campos

| Coluna | Descrição |
|---|---|
| Cliente | Razão social. |
| CNPJ | Do cartão CNPJ. |
| Responsável | Nome e e-mail de quem assina e recebe avisos. |
| Plano | Economy MEI, Essencial, Profissional, Empresarial ou Vitalício. |
| Capacidade contratada | Número de colaboradores do contrato. |
| Modalidade | Mensal, anual antecipado ou vitalício. |
| Valor | Valor contratado. |
| Desconto aprovado | % e referência do pedido de exceção. |
| Vencimento | Dia do mês ou data da cobrança anual. |
| Forma de pagamento | PIX, transferência, boleto ou cartão. |
| Início da vigência | Data. |
| Fim da vigência | Data ou "indeterminado". |
| Renovação | Automática ou manual. |
| Suporte até | Data final do suporte incluído. |
| Manutenção anual | Valor, ou "sob orçamento", e próxima data de cobrança (Vitalício). |
| Contrato arquivado | Caminho ou link do contrato assinado. |
| Proposta arquivada | Caminho ou link. |
| Status | Ativo, suspenso, cancelado ou inadimplente. |
| Observações | Acordos, exceções, histórico. |

## Regras de preenchimento

- Uma linha por contrato. Se o cliente tiver mais de um contrato ou unidade, crie linhas separadas.
- O valor e a capacidade devem ser idênticos aos do contrato assinado.
- No Vitalício, licença e manutenção ficam em colunas separadas. Nunca some as duas em um único valor.
- Toda exceção precisa da referência do pedido aprovado.
- Ao cancelar, não apague a linha: mude o status e registre a data.

## Rotina

| Quando | O que fazer |
|---|---|
| Diariamente | Conferir pagamentos e baixas. |
| Semanalmente | Conferir vencimentos dos próximos 30 dias. |
| Mensalmente | Conferir suporte a vencer e manutenções anuais do Vitalício. |
| A cada 30 dias antes do vencimento anual | Enviar aviso de renovação ou novo orçamento de manutenção. |

## Ligação com o sistema

O sistema tem uma **Central SaaS** visível apenas para o super administrador. Ela mostra empresas, funcionários por empresa e planos por faixa de preço, e permite cadastrar empresas e atribuir um plano. Ela **não** guarda contrato, vencimento, pagamento nem manutenção. Esses dados vivem nesta planilha.

Ao cadastrar uma empresa na Central SaaS, atribua o plano correspondente para o controle interno ficar coerente com a planilha.
