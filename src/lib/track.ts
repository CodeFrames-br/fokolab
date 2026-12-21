// Eventos de conversão. Nenhum rastreador externo é carregado aqui:
// os eventos vão para window.dataLayer (se um gerenciador for instalado com consentimento)
// e para um CustomEvent 'fokolab:track' que qualquer integração futura pode ouvir.
export type TrackEvent =
  | 'cta_comecar' | 'cta_demonstracao' | 'select_agency' | 'select_studio' | 'select_all'
  | 'view_planos' | 'cadastro_inicio' | 'cadastro_concluido'

export function track(event: TrackEvent, data: Record<string, unknown> = {}) {
  try {
    const w = window as unknown as { dataLayer?: unknown[] }
    w.dataLayer?.push({ event, ...data })
    window.dispatchEvent(new CustomEvent('fokolab:track', { detail: { event, ...data } }))
  } catch { /* sem efeito */ }
}
