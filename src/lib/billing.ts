// Cliente da camada de pagamentos (Edge Function `billing`).
// Ainda NÃO é usado por nenhuma tela: fica pronto para quando a integração com o Asaas for ativada.
// Nunca envie valores daqui: o servidor calcula tudo a partir do plano e dos acessos adicionais.
import { teamAuthLike } from './billingTransport'

export type BillingType = 'CREDIT_CARD' | 'PIX' | 'BOLETO' | 'UNDEFINED'
export const billing = {
  checkout: (plan: 'conteudo' | 'casamento' | 'completo', extras: number, billingType: BillingType, cpfCnpj: string) =>
    teamAuthLike<{ paymentUrl: string | null; value_cents: number }>('checkout', { plan, extras, billingType, cpfCnpj }),
  status: () => teamAuthLike<{ env: string; enabled: boolean; subscription: unknown; payments: unknown[] }>('status'),
  change: (plan: 'conteudo' | 'casamento' | 'completo', extras: number) => teamAuthLike<{ ok: boolean; value_cents: number }>('change', { plan, extras }),
  cancel: () => teamAuthLike<{ ok: boolean }>('cancel'),
}
