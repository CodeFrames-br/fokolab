export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const today = () => iso(new Date())
export const addDays = (n: number, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + n); return iso(d) }
export const fromIso = (s: string) => new Date(s + 'T12:00:00')
export const ddmm = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '')
export const hhmm = (t?: string | null) => (t ? t.slice(0, 5) : '')
export const longDate = (s: string) => {
  const t = fromIso(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}
export const brl = (cents?: number | null) =>
  ((cents ?? 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const toCents = (v: string) => Math.round((parseFloat(v.replace(',', '.')) || 0) * 100)
export const firstName = (n?: string | null) => (n ?? '').trim().split(/\s+/)[0] || ''
export const initial = (n?: string | null) => (n ?? '?').trim().charAt(0).toUpperCase() || '?'
export const timeAgo = (ts: string) =>
  new Date(ts).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
