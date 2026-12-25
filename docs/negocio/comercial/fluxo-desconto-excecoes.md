# Fluxo de desconto e exceções

Regra padrão: só existe o desconto de **5% no plano anual antecipado**. Qualquer outra condição é exceção e precisa de aprovação.

## O que é regra padrão (não precisa aprovação)

- 5% de desconto no anual antecipado, em qualquer plano.
- 12 meses de suporte técnico no anual.
- Desconto zero no mensal.
- Escolha do plano pela capacidade de colaboradores.
- Orçamento à parte para implantação, treinamento, personalizações e integrações.

## O que é exceção (precisa aprovação)

- Desconto acima de 5%.
- Preço diferente da tabela.
- Capacidade de colaboradores acima da faixa do plano.
- Suporte ou manutenção sem cobrança no Vitalício.
- Contrato com prazo ou renovação diferente do padrão.
- Condição de pagamento parcelado fora do padrão.
- Qualquer promessa de prazo de implantação.

> Quem aprova cada exceção e o teto de desconto: `[definir pela PontoFlow]`.

## Passo a passo da exceção

1. **Comercial** preenche o pedido: cliente, plano, valor de tabela, valor pedido, desconto em %, motivo e validade.
2. **Administrativo** confere a margem e registra o pedido no controle de orçamentos (ver [`../administrativo/controle-orcamentos.md`](../administrativo/controle-orcamentos.md)).
3. **Aprovador** `[definir: nome ou cargo]` aprova, recusa ou propõe outro valor.
4. **Comercial** só informa o cliente depois da aprovação registrada.
5. **Administrativo** anexa a aprovação à proposta e ao contrato.

## Pedido de exceção (modelo)

| Campo | Preenchimento |
|---|---|
| Data | `[data]` |
| Cliente | `[empresa]` |
| Colaboradores | `[N]` |
| Plano | `[plano]` |
| Valor de tabela | R$ `[valor]` |
| Valor pedido | R$ `[valor]` |
| Desconto | `[%]` |
| Motivo | `[concorrência, volume, contrato longo, outro]` |
| Validade da condição | `[prazo]` |
| Aprovado por | `[nome/cargo]` |
| Decisão | `[aprovado / recusado / outro valor]` |

## Regras

- Sem aprovação registrada, não há exceção. Combinado por telefone sem registro não vale.
- A exceção vale só para o cliente e o prazo indicados.
- Desconto não se acumula com outra promoção.
- O Vitalício não tem tabela de desconto: o preço inteiro é orçamento, com aprovação do aprovador.
