// Blocos compartilhados entre a home e as páginas por segmento.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ANNUAL_OFF_PCT, ANNUAL_PER_MONTH, ANNUAL_SAVING, BRAND, CTA, FEATURE_GROUPS, FEATURES, INSTITUTIONAL_VIDEO, LINKS, PLAN, SEAT,
  clampExtras, periodTotal, publishedFaq, reais, TRIAL_DAYS, type Period,
} from '../config/commercial'
import { SEGMENTS } from '../config/segments'
import { PHOTOS, photoSrcSet, photoUrl, type PhotoKey } from '../config/photos'
import { track } from '../lib/track'
import { Calendar, Clients, Finance, Frame, Overview, Production, Team } from './Mock'

export const Arrow = () => <span className="arrow" aria-hidden="true">↗</span>
export const Soon = () => <span className="soon">Em breve</span>

/** Botão principal de conversão: leva ao cadastro do teste grátis. */
export function TryCta({ origem, segment, note = true, variant = 'primary', className = '' }: { origem: string; segment?: string; note?: boolean; variant?: 'primary' | 'ink'; className?: string }) {
  return (
    <div className={'try ' + className}>
      <Link to={signupHref('mensal', 0, segment)} className={'btn btn-' + variant} onClick={() => track('cta_comecar', { origem, segmento: segment })}>{CTA.label} <Arrow /></Link>
      {note && <span className="try-note">{CTA.note}</span>}
    </div>
  )
}

/* ───────── Campanha e preferência de segmento (só na sessão) ───────── */
import { campaign } from '../lib/campaign'
export { captureCampaign, campaign, savedPick, savePick } from '../lib/campaign'

export function signupHref(period?: Period, extras = 0, segment?: string) {
  const sp = new URLSearchParams()
  if (period === 'anual') sp.set('periodo', 'anual')
  if (clampExtras(extras)) sp.set('extras', String(clampExtras(extras)))
  if (segment) sp.set('segmento', segment)
  Object.entries(campaign()).forEach(([k, v]) => sp.set(k, v))
  const q = sp.toString()
  return LINKS.signup + (q ? '?' + q : '')
}

// Formas de uso (antes eram planos separados). Hoje todas estão no mesmo plano.
export const SOLUTIONS = [
  { id: 'conteudo', name: 'Para quem cria conteúdo', desc: 'Agências, produtoras, designers, social medias e videomakers.' },
  { id: 'fotografia', name: 'Para quem registra histórias', desc: 'Fotógrafos, filmmakers de casamento e estúdios.' },
  { id: 'tudo', name: 'Para quem faz os dois', desc: 'Conteúdo e casamentos na mesma conta.' },
] as const
export type SolutionId = (typeof SOLUTIONS)[number]['id']

/* ───────── Revelação por foco ───────── */
export function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.15, rootMargin: '0px 0px -40px 0px' })
    document.querySelectorAll('.lp .rv:not(.in), .lp .focus-frame:not(.in), .lp .ph:not(.in)').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}

export function useSeo({ title, description, path }: { title: string; description: string; path: string }) {
  useEffect(() => {
    document.title = title
    const set = (sel: string, attr: string, val: string) => { const el = document.head.querySelector(sel); if (el) el.setAttribute(attr, val) }
    set('meta[name="description"]', 'content', description)
    set('link[rel="canonical"]', 'href', BRAND.domain + path)
    set('meta[property="og:title"]', 'content', title)
    set('meta[property="og:description"]', 'content', description)
    set('meta[property="og:url"]', 'content', BRAND.domain + path)
  }, [title, description, path])
}

/* ───────── Foto editorial ───────── */
export function Photo({ k, className = '', sizes = '100vw', eager, bw }: { k: PhotoKey; className?: string; sizes?: string; eager?: boolean; bw?: boolean }) {
  const p = PHOTOS[k]
  return (
    <figure className={'ph ' + className + (bw ? ' bw' : '')}>
      <img src={photoUrl(k, 1440)} srcSet={photoSrcSet(k)} sizes={sizes} alt={p.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : undefined} style={{ objectPosition: p.pos }} />
    </figure>
  )
}

/* ───────── Demonstração guiada ───────── */
const DemoCtx = createContext<{ open: () => void }>({ open: () => {} })
export const useDemo = () => useContext(DemoCtx)

const STEPS: { t: string; s: string; screen: () => ReactNode; active?: string }[] = [
  { t: 'Conheça sua operação', s: 'O dia começa com o que importa: agenda de hoje, tarefas, projetos e o que precisa de atenção.', screen: () => <Overview kind="all" />, active: 'Meu dia' },
  { t: 'Organize seus clientes', s: 'Cada cliente com contatos, projetos, contratos e cobranças ligados a ele.', screen: () => <Clients />, active: 'Clientes' },
  { t: 'Acompanhe seus projetos', s: 'Projeto, briefing, roteiro ou cronograma e dia de gravação, em etapas claras.', screen: () => <Production />, active: 'Projetos' },
  { t: 'Planeje suas próximas produções', s: 'Gravações, reuniões, casamentos e ensaios na mesma agenda, cada um com a sua cor.', screen: () => <Calendar />, active: 'Agenda' },
  { t: 'Distribua tarefas para sua equipe', s: 'Cada pessoa vê o que precisa fazer e até quando. A conversa fica no chat do estúdio.', screen: () => <Team />, active: 'Tarefas' },
  { t: 'Visualize seu financeiro', s: 'Recebido, a receber, despesas e resultado. Cada cobrança sai com QR Code Pix.', screen: () => <Finance />, active: 'Financeiro' },
]

export function DemoProvider({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false)
  const open = useCallback(() => { setOn(true); track('demo_started') }, [])
  return <DemoCtx.Provider value={{ open }}>{children}{on && <DemoModal onClose={() => setOn(false)} />}</DemoCtx.Provider>
}

function DemoModal({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0)
  const last = STEPS.length // a última etapa são os planos
  const closeRef = useRef<HTMLButtonElement>(null)
  const prevFocus = useRef<Element | null>(null)
  useEffect(() => {
    prevFocus.current = document.activeElement
    closeRef.current?.focus()
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setI((x) => Math.min(last, x + 1))
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; (prevFocus.current as HTMLElement | null)?.focus?.() }
  }, [onClose, last])
  useEffect(() => { if (i === last) track('demo_completed') }, [i, last])
  const step = STEPS[i]
  return (
    <div className="lp demo-modal" role="dialog" aria-modal="true" aria-labelledby="demo-title" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="dm-box">
        <div className="dm-top">
          <span className="dm-count">{String(Math.min(i + 1, last + 1)).padStart(2, '0')} / {String(last + 1).padStart(2, '0')}</span>
          <div className="dm-dots" aria-hidden="true">{Array.from({ length: last + 1 }, (_, n) => <i key={n} className={n === i ? 'on' : n < i ? 'done' : ''} />)}</div>
          <button ref={closeRef} className="btn btn-ghost btn-sm" onClick={onClose}>Encerrar</button>
        </div>
        <div className="dm-body demo-swap" key={i}>
          <div className="dm-copy">
            <h2 className="h3" id="demo-title">{step ? step.t : 'Conheça o plano'}</h2>
            <p>{step ? step.s : 'Um plano com tudo incluído, no mensal ou no anual. Todos os dados desta demonstração são fictícios.'}</p>
          </div>
          <div className="dm-screen">
            {step ? <Frame active={step.active}>{step.screen()}</Frame> : (
              <div className="dm-plans">
                <Link to={signupHref('mensal')} className="dm-plan" onClick={() => track('plan_selected', { periodo: 'mensal', origem: 'demo' })}>
                  <b>Mensal</b><span>{PLAN.audience}</span><em>{reais(PLAN.monthlyCents)}<small>/mês</small></em>
                </Link>
                <Link to={signupHref('anual')} className="dm-plan hl" onClick={() => track('plan_selected', { periodo: 'anual', origem: 'demo' })}>
                  <b>Anual</b><span>Equivale a {reais(ANNUAL_PER_MONTH)}/mês. Economia de {reais(ANNUAL_SAVING)}.</span><em>{reais(PLAN.annualCents)}<small>/ano</small></em>
                </Link>
              </div>
            )}
          </div>
        </div>
        <div className="dm-nav">
          <button className="btn btn-ghost" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>Voltar</button>
          {i < last ? <button className="btn btn-primary" onClick={() => setI(i + 1)}>Avançar <Arrow /></button>
            : <Link to={signupHref()} className="btn btn-primary" onClick={() => { track('cta_comecar', { origem: 'demo' }); onClose() }}>{CTA.label} <Arrow /></Link>}
        </div>
        <p className="demo-note" style={{ textAlign: 'center', marginTop: 8 }}>Dados fictícios. Use as setas do teclado para navegar.</p>
      </div>
    </div>
  )
}

/* ───────── Cabeçalho ───────── */
export function Header({ home = false, solidAlways = false }: { home?: boolean; solidAlways?: boolean }) {
  const [solid, setSolid] = useState(solidAlways)
  const [menu, setMenu] = useState<null | 'quem' | 'sol'>(null)
  const [mobile, setMobile] = useState(false)
  const loc = useLocation()
  const navRef = useRef<HTMLElement>(null)
  const h = (id: string) => (home ? '#' + id : '/#' + id)
  const local = (id: string) => '#' + id // seções que existem em todas as páginas comerciais
  useEffect(() => {
    if (solidAlways) return
    const on = () => setSolid(window.scrollY > 24)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [solidAlways])
  useEffect(() => { setMenu(null); setMobile(false) }, [loc.pathname])
  useEffect(() => { document.body.style.overflow = mobile ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [mobile])
  useEffect(() => {
    if (!menu) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null) }
    const c = (e: MouseEvent) => { if (!navRef.current?.contains(e.target as Node)) setMenu(null) }
    window.addEventListener('keydown', k); window.addEventListener('mousedown', c)
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('mousedown', c) }
  }, [menu])
  const go = () => { setMenu(null); setMobile(false) }
  const groups: [string, typeof SEGMENTS][] = [
    ['Agências e produção', SEGMENTS.filter((s) => s.group === 'agencias')],
    ['Fotografia e eventos', SEGMENTS.filter((s) => s.group === 'foto')],
  ]
  const free = SEGMENTS.filter((s) => s.group === 'outros')
  return (
    <header className={'lp-head' + (solid ? ' solid' : '') + (mobile ? ' open' : '')}>
      <div className="wrap bar">
        <Link to="/" className="lp-logo" aria-label="fokolab, página inicial">foko<b>lab</b>.</Link>
        <nav className="lp-nav" aria-label="Principal" ref={navRef}>
          <a href={h('visao')}>Produto</a>
          <div className="lp-drop">
            <button aria-expanded={menu === 'quem'} aria-controls="mm-quem" onClick={() => setMenu(menu === 'quem' ? null : 'quem')}>Para quem</button>
            {menu === 'quem' && (
              <div className="lp-mega" id="mm-quem">
                {groups.map(([g, list]) => (
                  <div key={g}><h6>{g}</h6>{list.map((s) => <Link key={s.slug} to={'/' + s.slug} onClick={go}><b>{s.menu}</b><span>{s.menuDesc}</span></Link>)}</div>
                ))}
                <div className="lp-mega-foot">{free.map((s) => <Link key={s.slug} to={'/' + s.slug} onClick={go}><b>{s.menu}</b><span>{s.menuDesc}</span></Link>)}</div>
              </div>
            )}
          </div>
          <div className="lp-drop">
            <button aria-expanded={menu === 'sol'} aria-controls="mm-sol" onClick={() => setMenu(menu === 'sol' ? null : 'sol')}>Soluções</button>
            {menu === 'sol' && (
              <div className="lp-drop-menu" id="mm-sol">
                {SOLUTIONS.map((x) => <a key={x.id} href={h(x.id)} onClick={go}><b>{x.name}</b><span>{x.desc}</span></a>)}
              </div>
            )}
          </div>
          <a href={local('planos')}>Planos</a>
          <a href={local('duvidas')}>Dúvidas</a>
        </nav>
        <div className="right">
          <Link to={LINKS.login} className="enter">Entrar</Link>
          <Link to={signupHref()} className="btn btn-primary btn-sm" onClick={() => track('cta_comecar', { origem: 'header' })}>{CTA.label} <Arrow /></Link>
          <button className="lp-burger" aria-label="Abrir menu" aria-expanded={mobile} onClick={() => setMobile(true)}><span /><span /></button>
        </div>
      </div>
      {mobile && (
        <div className="lp-mobile" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="top"><span className="lp-logo">foko<b style={{ color: 'var(--blue)' }}>lab</b>.</span><button className="btn btn-ghost btn-sm" onClick={() => setMobile(false)}>Fechar</button></div>
          <nav>
            <a href={h('visao')} onClick={go}>Produto</a>
            <details><summary>Para quem</summary>
              {SEGMENTS.map((s) => <Link key={s.slug} className="sub" to={'/' + s.slug} onClick={go}>{s.menu}</Link>)}
            </details>
            <details><summary>Soluções</summary>
              {SOLUTIONS.map((x) => <a key={x.id} className="sub" href={h(x.id)} onClick={go}>{x.name}</a>)}
            </details>
            <a href={local('planos')} onClick={go}>Planos</a>
            <a href={local('duvidas')} onClick={go}>Dúvidas</a>
          </nav>
          <div className="cta-row">
            <Link to={LINKS.login} className="btn btn-ghost">Entrar</Link>
            <Link to={signupHref()} className="btn btn-primary" onClick={() => { go(); track('cta_comecar', { origem: 'menu' }) }}>{CTA.label} <Arrow /></Link>
          </div>
        </div>
      )}
    </header>
  )
}

/* ───────── Jornada ───────── */
export function Journey({ steps, light }: { steps: string[]; light?: boolean }) {
  return (
    <ol className={'journey' + (light ? ' light' : '')} aria-label="Jornada de trabalho">
      {steps.map((s, i) => <li key={s} className="rv" style={{ transitionDelay: `${i * 0.05}s` }}><span>{String(i + 1).padStart(2, '0')}</span>{s}</li>)}
    </ol>
  )
}

/* ───────── Plano único, simulador e tudo o que está incluído ───────── */
export function Pricing() {
  const ref = useRef<HTMLElement>(null)
  const [period, setPeriod] = useState<Period>('mensal')
  const [extras, setExtras] = useState(0)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { track('pricing_view'); io.disconnect() } }, { threshold: 0.25 })
    io.observe(el); return () => io.disconnect()
  }, [])
  const change = (n: number) => { const v = clampExtras(n); if (v > extras) track('extra_user_added', { total: v }); setExtras(v) }
  const per = period === 'anual' ? '/ano' : '/mês'
  const seatLine = period === 'anual' ? SEAT.priceCents * 12 : SEAT.priceCents
  return (
    <section id="planos" ref={ref} aria-labelledby="pl-t">
      <div className="wrap">
        <p className="eyebrow rv">Plano</p>
        <h2 className="h2 rv" id="pl-t">Um plano.<br />Tudo incluído.</h2>
        <p className="lead rv d1">Sem módulos e sem escolher o que fica de fora. Experimente tudo por {TRIAL_DAYS} dias grátis e só depois escolha mensal ou anual.</p>
        <div className="seg-lp period rv" role="radiogroup" aria-label="Período de cobrança">
          {(['mensal', 'anual'] as Period[]).map((x) => (
            <button key={x} role="radio" aria-checked={period === x} aria-pressed={period === x} onClick={() => { setPeriod(x); track('plan_selected', { periodo: x, origem: 'planos' }) }}>
              {x === 'mensal' ? 'Mensal' : <>Anual <span className="off">−{ANNUAL_OFF_PCT}%</span></>}
            </button>
          ))}
        </div>
        <div className="one-plan rv">
          <div className="plan hl">
            <div className="tag">{CTA.note} {period === 'anual' ? `Economize ${reais(ANNUAL_SAVING)} por ano.` : 'Tudo incluído.'}</div>
            <h3>{PLAN.name}</h3>
            <p className="aud">{PLAN.audience}</p>
            <div className="price">{reais(period === 'anual' ? PLAN.annualCents : PLAN.monthlyCents)}<small className="per"> {per}</small></div>
            <p className="aud strong">{period === 'anual' ? `Equivale a ${reais(ANNUAL_PER_MONTH)} por mês, pago uma vez por ano.` : `Ou ${reais(PLAN.annualCents)} por ano no plano anual.`}</p>
            <ul>{PLAN.includes.map((i) => <li key={i}>{i}</li>)}</ul>
            <Link to={signupHref(period)} className="btn btn-primary" onClick={() => track('plan_selected', { periodo: period, origem: 'card' })}>{CTA.label} <Arrow /></Link>
          </div>
          <div className="sim-sum" aria-live="polite" aria-labelledby="sim-t">
            <h3 className="h3" id="sim-t" style={{ color: '#fff', marginBottom: 8 }}>Monte seu fokolab.</h3>
            <div><span>Plano {period}</span><b>{reais(period === 'anual' ? PLAN.annualCents : PLAN.monthlyCents)}{per}</b></div>
            <div className="stepper dark" role="group" aria-label="Acessos adicionais de equipe">
              <span><b>Acessos de equipe</b><small>{reais(SEAT.priceCents)}/mês cada · até {SEAT.max}</small></span>
              <button aria-label="Remover um acesso" onClick={() => change(extras - 1)} disabled={extras === 0}>−</button>
              <output aria-live="polite">{extras}</output>
              <button aria-label="Adicionar um acesso" onClick={() => change(extras + 1)} disabled={extras >= SEAT.max}>+</button>
            </div>
            {extras > 0 && <div><span>{extras} {extras === 1 ? 'acesso adicional' : 'acessos adicionais'}</span><b>{reais(extras * seatLine)}{per}</b></div>}
            <div className="tot"><span>Total</span><b>{reais(periodTotal(period, extras))}{per}</b></div>
            <Link to={signupHref(period, extras)} className="btn btn-primary" onClick={() => track('plan_selected', { periodo: period, extras, origem: 'simulador_cta' })}>{CTA.label} <Arrow /></Link>
            <small>{CTA.note} Você só escolhe e paga no fim do teste. O acesso do dono está incluído.</small>
          </div>
        </div>
        <details className="compare">
          <summary>Ver tudo o que está incluído</summary>
          <div className="incl">
            {FEATURE_GROUPS.map((g) => (
              <div key={g}>
                <h4>{g}</h4>
                <ul>{FEATURES.filter((f) => f.group === g).map((f) => <li key={f.name} className={f.status === 'soon' ? 'soon-item' : ''}>{f.name}{f.status === 'soon' && <> <Soon /></>}</li>)}</ul>
              </div>
            ))}
          </div>
        </details>
      </div>
    </section>
  )
}

/* ───────── Segurança ───────── */
const TRUST: [string, string][] = [
  ['Cada empresa vê só os próprios dados.', 'O isolamento entre empresas é feito por regras de acesso dentro do banco de dados, não apenas na tela.'],
  ['Valores só para o dono.', 'Orçamentos, valores das negociações e o Financeiro ficam fora do alcance da equipe.'],
  ['Dois níveis de acesso.', 'Dono e equipe. O dono cria, redefine e desativa os acessos quando quiser.'],
  ['Nuvem com servidores no Brasil.', 'Os dados ficam em nuvem, em servidores em São Paulo, e a conexão é sempre segura (HTTPS).'],
  ['Em qualquer dispositivo.', 'Celular, tablet ou computador, direto no navegador, sem instalar nada.'],
]
export function Security() {
  return (
    <section className="white" id="seguranca" aria-labelledby="seg-t">
      <div className="wrap trust">
        <div>
          <p className="eyebrow rv">Segurança e confiança</p>
          <h2 className="h2 rv" id="seg-t">Seu trabalho merece cuidado.<br />Seus dados também.</h2>
          <p className="lead rv d1">Construímos o fokolab para guardar informações de clientes, contratos e finanças com o cuidado que elas pedem.</p>
          <p className="links rv"><Link to={LINKS.terms}>Termos de uso</Link><Link to={LINKS.privacy}>Política de privacidade</Link><Link to={LINKS.contact}>Contato</Link></p>
        </div>
        <ul className="trust-list">{TRUST.map(([b, s]) => <li key={b} className="rv"><b>{b}</b><span>{s}</span></li>)}</ul>
      </div>
    </section>
  )
}

/* ───────── Dúvidas ───────── */
export function Faq({ extra = [] }: { extra?: [string, string][] }) {
  const list: [string, string][] = [...extra, ...publishedFaq().map((f) => [f.q, f.a] as [string, string])]
  const seen = new Set<string>()
  const items = list.filter(([q]) => (seen.has(q) ? false : (seen.add(q), true)))
  return (
    <section className="paper" id="duvidas" aria-labelledby="faq-t">
      <div className="wrap faq-grid">
        <h2 className="h2 rv" id="faq-t">Ainda tem dúvidas?</h2>
        <div>
          <div className="faq">{items.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
          <TryCta origem="faq" variant="ink" className="rv" />
        </div>
      </div>
    </section>
  )
}

/* ───────── Manifesto ───────── */
export function Manifesto({ ctaHref = signupHref() }: { ctaHref?: string }) {
  return (
    <section className="dark manifesto" aria-labelledby="man-t">
      <Photo k="manifesto" className="bg" />
      <div className="veil" aria-hidden="true" />
      <div className="wrap" style={{ position: 'relative' }}>
        <div className="poem rv">
          <p>Você começou porque amava criar.</p>
          <p className="lines">Fotografar.<br />Filmar.<br />Desenhar.<br />Contar histórias.</p>
          <p>Com o tempo, vieram os contratos, as cobranças, os prazos, as planilhas e as responsabilidades.</p>
          <p>E aquilo que você mais amava fazer começou a disputar espaço com tudo o que precisava resolver.</p>
          <p className="lines">Criamos o fokolab para devolver esse espaço a você.</p>
        </div>
        <h2 className="h1 rv" id="man-t" style={{ marginTop: 56 }}>Volte a focar<br />no que você <span className="accent">ama.</span></h2>
        <div className="cta-row rv" style={{ alignItems: 'center' }}><Link to={ctaHref} className="btn btn-primary" onClick={() => track('cta_comecar', { origem: 'manifesto' })}>{CTA.label} <Arrow /></Link><span className="try-note">{CTA.note}</span></div>
      </div>
    </section>
  )
}

/* ───────── Rodapé ───────── */
export function Footer({ home = false }: { home?: boolean }) {
  const h = (id: string) => (home ? '#' + id : '/#' + id)
  return (
    <footer className="lp-foot" id="rodape">
      <div className="wrap">
        <p className="big" aria-label="fokolab">foko<b>lab</b>.</p>
        <p style={{ fontSize: 19, marginTop: 16, color: '#a1a1a6' }}>{BRAND.tagline} {BRAND.concept}</p>
        <div className="cols">
          <div><h4>Produto</h4><ul><li><a href={h('visao')}>Visão 360º</a></li><li><a href={h('demonstracao')}>Demonstração</a></li><li><a href={h('planos')}>Planos</a></li><li><a href={h('seguranca')}>Segurança</a></li></ul></div>
          <div><h4>Para quem</h4><ul>{SEGMENTS.map((s) => <li key={s.slug}><Link to={'/' + s.slug}>{s.menu}</Link></li>)}</ul></div>
          <div><h4>Soluções</h4><ul>{SOLUTIONS.map((x) => <li key={x.id}><a href={h(x.id)}>{x.name}</a></li>)}</ul></div>
          <div><h4>Empresa</h4><ul><li><Link to={LINKS.contact}>Contato</Link></li><li><Link to={LINKS.terms}>Termos de uso</Link></li><li><Link to={LINKS.privacy}>Privacidade</Link></li></ul></div>
          <div><h4>Acesso</h4><ul><li><Link to={LINKS.login}>Entrar</Link></li><li><Link to={signupHref()}>Criar conta</Link></li></ul></div>
        </div>
        <p className="fine">© {new Date().getFullYear()} fokolab · {BRAND.signature}</p>
      </div>
    </footer>
  )
}

/* ───────── CTA fixo no celular ───────── */
export function MobileCta({ href = signupHref(), label = CTA.label }: { href?: string; label?: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    let footVisible = false
    const foot = document.getElementById('rodape')
    const io = foot ? new IntersectionObserver(([e]) => { footVisible = e.isIntersecting; on() }) : null
    if (foot && io) io.observe(foot)
    const on = () => {
      const active = document.activeElement
      const typing = !!active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)
      setShow(window.scrollY > window.innerHeight * 0.9 && !footVisible && !typing)
    }
    on(); window.addEventListener('scroll', on, { passive: true }); window.addEventListener('focusin', on); window.addEventListener('focusout', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('focusin', on); window.removeEventListener('focusout', on); io?.disconnect() }
  }, [])
  return (
    <div className={'m-cta' + (show ? ' on' : '')} aria-hidden={!show}>
      <Link to={href} className="btn btn-primary" tabIndex={show ? 0 : -1} onClick={() => track('cta_comecar', { origem: 'cta_fixo' })}>{label} <Arrow /></Link>
    </div>
  )
}

export const institutionalVideo = INSTITUTIONAL_VIDEO
