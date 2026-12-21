// Eventos de conversão. Nenhum rastreador externo é carregado aqui:
// os eventos vão para window.dataLayer (se um gerenciador for instalado, com consentimento)
// e para um CustomEvent 'fokolab:track' que qualquer integração futura pode ouvir.
// Nunca envie dados pessoais (nome, e-mail, telefone) nos eventos.
export type TrackEvent =
  | 'landing_view' | 'segment_selected' | 'demo_started' | 'demo_completed' | 'pricing_view'
  | 'plan_selected' | 'extra_user_added' | 'signup_started' | 'signup_completed'
  | 'checkout_started' | 'subscription_activated' | 'cta_comecar'

export function track(event: TrackEvent, data: Record<string, unknown> = {}) {
  try {
    const w = window as unknown as { dataLayer?: unknown[] }
    w.dataLayer?.push({ event, ...data })
    window.dispatchEvent(new CustomEvent('fokolab:track', { detail: { event, ...data } }))
  } catch { /* sem efeito */ }
}
