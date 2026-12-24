// Cliente da camada de pagamentos (Edge Function `billing`).
// Ainda NÃO é usado por nenhuma tela: fica pronto para quando a integração com o Asaas for ativada.
// Nunca envie valores daqui: o servidor calcula tudo a partir do plano e dos acessos adicionais.
import { teamAuthLike } from './billingTransport'

export type BillingType = 'CREDIT_CARD' | 'PIX' | 'BOLETO' | 'UNDEFINED'
export const billing = {
  checkout: (period: 'mensal' | 'anual', extras: number, billingType: BillingType, cpfCnpj: string) =>
    teamAuthLike<{ paymentUrl: string | null; value_cents: number }>('checkout', { period, extras, billingType, cpfCnpj }),
  status: () => teamAuthLike<{ env: string; enabled: boolean; subscription: unknown; payments: unknown[] }>('status'),
  change: (period: 'mensal' | 'anual', extras: number) => teamAuthLike<{ ok: boolean; value_cents: number }>('change', { period, extras }),
  cancel: () => teamAuthLike<{ ok: boolean }>('cancel'),
}
