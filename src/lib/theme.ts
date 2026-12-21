export type Theme = 'noite' | 'claro' | 'auto'
export function applyTheme(t: Theme) {
  try { localStorage.setItem('foko-theme', t) } catch { /* sem armazenamento */ }
  const real = t === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'noite') : t
  document.documentElement.dataset.theme = real
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', real === 'claro' ? '#f5f5f7' : '#000000')
}
export const savedTheme = (): Theme => {
  try { return (localStorage.getItem('foko-theme') as Theme) || 'noite' } catch { return 'noite' }
}
