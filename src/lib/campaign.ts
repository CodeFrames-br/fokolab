// Parâmetros de campanha (UTM etc.) e preferência de segmento, guardados só durante a sessão.
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'ref']
export const ss = {
  get: (k: string) => { try { return sessionStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string | null) => { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v) } catch { /* modo privado */ } },
}
export function captureCampaign() {
  const sp = new URLSearchParams(location.search)
  const found: Record<string, string> = {}
  UTM_KEYS.forEach((k) => { const v = sp.get(k); if (v && /^[\w\-.~ %+]{1,120}$/.test(v)) found[k] = v })
  if (Object.keys(found).length) ss.set('foko-utm', JSON.stringify(found))
}
export const campaign = (): Record<string, string> => { try { return JSON.parse(ss.get('foko-utm') ?? '{}') } catch { return {} } }
export const savedPick = () => ss.get('foko-seg')
export const savePick = (id: string | null) => ss.set('foko-seg', id)
