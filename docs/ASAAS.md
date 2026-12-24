# Cobrança recorrente com Asaas — preparação

**Status:** preparada, **não ativada**. Nenhuma cobrança real é criada, nenhuma tabela foi aplicada
no banco e a função `billing` não foi publicada. O fluxo comercial atual (cadastro direto) continua igual.

## Fluxo previsto
Escolha do plano → Cadastro → Pagamento (página segura do Asaas) → Confirmação (webhook) →
Assinatura ativa → Acesso liberado (`organizations.access_status = 'active'`) → Onboarding.

## Peças no repositório
| Peça | Onde | Situação |
|---|---|---|
| Tabelas (`subscriptions`, `billing_payments`, `billing_events`, `billing_customers`) e `organizations.access_status` | `supabase/migrations_pending/20261222000100_billing.sql` | não aplicada |
| Edge Function `billing` (checkout, status, troca de plano, cancelamento, webhook) | `supabase/functions/billing/index.ts` | não publicada |
| Cliente no front | `src/lib/billing.ts` | não usado por nenhuma tela |

## Variáveis de ambiente (só na Edge Function, nunca no navegador)
| Variável | Exemplo | Para quê |
|---|---|---|
| `ASAAS_ENV` | `sandbox` ou `production` | escolhe `https://api-sandbox.asaas.com/v3` ou `https://api.asaas.com/v3` |
| `ASAAS_API_KEY` | chave do ambiente escolhido | autenticação (header `access_token`). Chaves de sandbox e produção são diferentes |
| `ASAAS_WEBHOOK_TOKEN` | 32 a 255 caracteres aleatórios, sem espaços | validado no header `asaas-access-token` de cada notificação. Não reutilize a chave de API |
| `BILLING_ENABLED` | `true` | sem isso a função recusa criar cobranças |
| `PUBLIC_SITE_URL` | `https://fokolab.com.br` | origem permitida (CORS) |

## Regras implementadas
- Valor calculado **sempre no servidor** (`MONTHLY_CENTS`, `ANNUAL_CENTS`, `SEAT_CENTS`, `SEAT_MAX` — espelho de `src/config/commercial.ts`; alterar os dois juntos). Plano único, ciclo `MONTHLY` ou `YEARLY`.
- Cartão pago na **página segura do Asaas** (`invoiceUrl`): nenhum dado de cartão ou CVV passa pelo fokolab.
- Webhook autenticado pelo token, comparação em tempo constante, e **idempotente** (`billing_events.id` = id do evento).
- Status de pagamento (assinatura/cobranças) **separado** do status de acesso à plataforma.
- Uma assinatura aberta por estúdio (índice único parcial).
- Assinaturas de clientes atuais não são alteradas.

## Para ativar (quando autorizado)
1. Criar a conta no Asaas **sandbox** e gerar a chave de API.
2. Aplicar a migração (`migrations_pending` → `migrations`).
3. Publicar a função `billing` com `verify_jwt = false` e configurar as variáveis acima, com `ASAAS_ENV=sandbox`.
4. Cadastrar o webhook no Asaas apontando para `https://npvwdzszkucpberaebyq.supabase.co/functions/v1/billing?webhook=1`, com o `authToken`, e marcar eventos de cobrança e de assinatura.
5. Ligar a etapa de pagamento no cadastro (após criar a conta, chamar `billing.checkout` e redirecionar para `paymentUrl`).
6. Testar no sandbox; só então trocar para produção.

## Pendências de negócio
- Período de teste (hoje: nenhum — `TRIAL_DAYS = null`).
- Regra de acesso enquanto o primeiro pagamento não é confirmado (liberar já ou só depois?).
- Prazo de tolerância para atraso antes de suspender o acesso.
- Política de cancelamento e de retenção de dados.
- **Pix Automático:** o Asaas oferece, mas depende de elegibilidade da conta e de autorização do pagador. A função hoje cria assinatura mensal com `PIX` (Pix recorrente com cobrança mensal) ou `CREDIT_CARD`; o Pix Automático entra quando a conta for habilitada.
