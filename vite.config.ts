import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { SEGMENTS } from './src/config/segments'
import { PHOTOS } from './src/config/photos'
import { BRAND, PLAN } from './src/config/commercial'

// Gera um HTML próprio para cada página pública (title, description, canonical, Open Graph e um
// conteúdo inicial legível por buscadores e por prévias de link, que não executam JavaScript).
// O React substitui esse conteúdo assim que carrega. Também gera o sitemap.xml.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
type Page = { path: string; title: string; desc: string; h1: string; body: string[]; image?: string; index: boolean }

const ogPhoto = (id?: string) => (id ? `https://images.unsplash.com/photo-${id}?fm=jpg&fit=crop&w=1200&h=630&q=75` : undefined)
const pages: Page[] = [
  {
    path: '/', index: true,
    title: 'Fokolab — Gestão para agências, fotógrafos e estúdios',
    desc: 'Seu negócio em foco. A plataforma de gestão para quem vive de criar: clientes, CRM, orçamentos, projetos, produção, equipe e financeiro em um só lugar.',
    h1: 'Seu negócio em foco.',
    body: [BRAND.signature, 'Do primeiro orçamento à última entrega. Organize clientes, projetos, produções, equipe e finanças com uma visão completa do seu negócio.', `${PLAN.desc} R$ ${(PLAN.monthlyCents / 100).toFixed(2).replace('.', ',')} por mês ou R$ ${(PLAN.annualCents / 100).toFixed(2).replace('.', ',')} por ano.`],
  },
  ...SEGMENTS.map((s) => ({
    path: '/' + s.slug, index: true, title: s.seoTitle, desc: s.seoDesc, h1: s.headline.replace('\n', ' '),
    body: [s.sub, ...s.pains, ...s.priorities], image: ogPhoto(PHOTOS[s.photo].id),
  })),
  { path: '/termos-de-uso', index: false, title: 'Termos de uso — fokolab', desc: 'Termos de uso do fokolab.', h1: 'Termos de uso', body: [] },
  { path: '/politica-de-privacidade', index: false, title: 'Política de privacidade — fokolab', desc: 'Política de privacidade do fokolab.', h1: 'Política de privacidade', body: [] },
  { path: '/contato', index: true, title: 'Contato — fokolab', desc: 'Fale com o fokolab: dúvidas sobre planos, sua conta ou parcerias.', h1: 'Fale com o fokolab', body: [] },
  { path: '/cadastro', index: false, title: 'Criar conta — fokolab', desc: 'Crie sua conta no fokolab.', h1: 'Vamos colocar seu negócio em foco.', body: [] },
  { path: '/login', index: false, title: 'Entrar — fokolab', desc: 'Entre no fokolab.', h1: 'Entrar', body: [] },
]

function prerender(): Plugin {
  return {
    name: 'fokolab-prerender',
    apply: 'build',
    closeBundle() {
      const dist = join(process.cwd(), 'dist')
      const base = readFileSync(join(dist, 'index.html'), 'utf8')
      for (const p of pages) {
        const url = BRAND.domain + (p.path === '/' ? '/' : p.path)
        let html = base
          .replace(/<title>.*?<\/title>/, `<title>${esc(p.title)}</title>`)
          .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(p.desc)}`)
          .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
          .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
          .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(p.title)}`)
          .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(p.desc)}`)
        if (p.image) html = html.replace(/(<meta property="og:image" content=")[^"]*/, `$1${esc(p.image)}`)
        if (!p.index) html = html.replace('</head>', '  <meta name="robots" content="noindex" />\n</head>')
        const fallback = `<div class="prerender"><p class="pr-logo">foko<b>lab</b>.</p><h1>${esc(p.h1)}</h1>${p.body.map((b) => `<p>${esc(b)}</p>`).join('')}</div>`
        html = html.replace('<div id="root"></div>', `<div id="root">${fallback}</div>`)
        const dir = p.path === '/' ? dist : join(dist, p.path)
        mkdirSync(dir, { recursive: true })
        writeFileSync(join(dir, 'index.html'), html)
      }
      const today = new Date().toISOString().slice(0, 10)
      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => p.index).map((p) => `  <url><loc>${BRAND.domain}${p.path === '/' ? '/' : p.path}</loc><lastmod>${today}</lastmod><priority>${p.path === '/' ? '1.0' : '0.8'}</priority></url>`).join('\n')}\n</urlset>\n`
      writeFileSync(join(dist, 'sitemap.xml'), sitemap)
    },
  }
}

export default defineConfig({
  plugins: [react(), prerender()],
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
})
