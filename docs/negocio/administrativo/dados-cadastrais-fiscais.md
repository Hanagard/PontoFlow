# Dados cadastrais, fiscais e de pagamento

Dados que o administrativo mantém para emitir cobrança e nota fiscal e para pagar serviços.

## 1. Dados do PontoFlow

Campos `[definir]` — preencha uma vez e mantenha atualizado:

| Campo | Valor |
|---|---|
| Razão social | `[definir]` |
| Nome fantasia | PontoFlow |
| CNPJ | `[definir]` |
| Inscrição municipal | `[definir]` |
| Regime tributário | `[definir]` |
| Endereço completo | `[definir]` |
| E-mail fiscal | `[definir]` |
| Telefone | `[definir]` |
| Responsável legal | `[definir]` |

## 2. Conta e meios de pagamento

| Campo | Valor |
|---|---|
| Banco | `[definir]` |
| Agência e conta | `[definir]` |
| Chave PIX | `[definir]` |
| Meios aceitos | `[definir: PIX, transferência, boleto, cartão]` |
| Emissor de nota fiscal | `[definir: sistema ou contador]` |
| Contador responsável | `[definir: nome e contato]` |

## 3. Dados do cliente (por contrato)

- Razão social e CNPJ (iguais ao cartão CNPJ).
- Inscrição estadual/municipal, se exigida na nota.
- Endereço completo com CEP.
- E-mail para envio de nota e cobrança.
- Responsável financeiro: nome, e-mail e telefone.
- Dados de faturamento: dia de vencimento, forma de pagamento, centro de custo ou ordem de compra, se houver.
- Clientes com retenção de tributos: `[definir regra]`.

## 4. Regras

- CNPJ do cliente deve bater com o cartão CNPJ. Em caso de divergência, peça correção antes de emitir.
- A nota deve citar o serviço conforme o contrato: licença de uso, mensalidade, manutenção anual ou serviço.
- No Vitalício, licença e manutenção anual devem sair em linhas separadas na nota, quando possível.
- Não informe dados bancários por canais não oficiais. Cliente que pedir confirmação: ligue para o número do contrato.
- Guardar notas emitidas e comprovantes por `[definir prazo, sugestão: 5 anos]`.
