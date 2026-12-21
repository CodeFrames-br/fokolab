// Página de vendas por profissão (/agencias, /fotografos…), montada a partir de config/segments.ts.
import { useEffect } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import './landing.css'
import { PLANS, featuresFor } from '../config/commercial'
import { segmentBySlug } from '../config/segments'
import { track } from '../lib/track'
import { Finance, Frame, Overview } from './Mock'
import { Arrow, DemoProvider, Faq, Footer, Header, Journey, Manifesto, MobileCta, Photo, Pricing, Security, captureCampaign, savePick, signupHref, useDemo, useReveal, useSeo } from './shared'
import { PICKS } from '../config/segments'

function SegHero({ slug }: { slug: string }) {
  const s = segmentBySlug(slug)!
  const demo = useDemo()
  return (
    <section className="dark seg-hero" aria-labelledby="seg-h1">
      <Photo k={s.photo} className="bg" eager />
      <div className="veil" aria-hidden="true" />
      <div className="wrap">
        <p className="eyebrow rv">{s.eyebrow}</p>
        <h1 className="h1 seg-h1 rv" id="seg-h1">{s.headline.split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}</h1>
        <p className="lead rv d1">{s.sub}</p>
        <div className="cta-row rv d2">
          <Link to={signupHref(s.plan, 0, s.slug)} className="btn btn-primary" onClick={() => track('plan_selected', { plano: s.plan, origem: 'hero_segmento', segmento: s.slug })}>{s.cta} <Arrow /></Link>
          <button className="btn btn-ghost" onClick={demo.open}>Ver demonstração</button>
        </div>
      </div>
    </section>
  )
}

export default function SegmentPage() {
  const slug = useLocation().pathname.replace(/^\/|\/$/g, '')
  const s = segmentBySlug(slug)
  useSeo({ title: s?.seoTitle ?? 'fokolab', description: s?.seoDesc ?? '', path: '/' + slug })
  useEffect(() => {
    if (!s) return
    captureCampaign(); track('landing_view', { pagina: s.slug })
    const pick = PICKS.find((p) => p.seg === s.slug)
    if (pick) savePick(pick.id)
  }, [s])
  useReveal([slug])
  if (!s) return <Navigate to="/" replace />
  const plan = PLANS.find((p) => p.slug === s.plan)!
  const feats = featuresFor(s.plan).filter((f) => s.priorities.includes(f.name))
  return (
    <DemoProvider>
      <div className="lp">
        <a href="#dores" className="skip">Pular para o conteúdo</a>
        <Header />
        <main>
          <SegHero slug={slug} />

          <section className="white" id="dores" aria-labelledby="dores-t">
            <div className="wrap split">
              <div>
                <p className="eyebrow rv">Você conhece essa rotina</p>
                <h2 className="h2 rv" id="dores-t">O que tira o seu tempo hoje.</h2>
                <ol className="qs">{s.pains.map((p, i) => <li key={p} className="rv"><span>{String(i + 1).padStart(2, '0')}</span>{p}</li>)}</ol>
              </div>
              <Photo k={s.photo2} className="tall rv" sizes="(max-width: 960px) 100vw, 45vw" />
            </div>
          </section>

          <section className="dark" id="visao" aria-labelledby="sv-t">
            <div className="wrap">
              <p className="eyebrow rv">Na prática</p>
              <h2 className="h2 rv" id="sv-t">Sua rotina, organizada<br />em uma tela.</h2>
              <div className="demo" style={{ marginTop: 48 }}>
                <div className="focus-frame"><Frame active="Meu dia"><Overview kind={s.kind} /></Frame><p className="demo-note">Dados fictícios, apenas para demonstração.</p></div>
                <div className="notes">
                  <p className="eyebrow" style={{ marginTop: 18 }}>Projetos como os seus</p>
                  {s.examples.map(([t, d]) => <div key={t}><b>{t}</b><span>{d}</span></div>)}
                </div>
              </div>
            </div>
          </section>

          <section className="white" aria-labelledby="rec-t">
            <div className="wrap">
              <p className="eyebrow rv">O que mais vai ajudar você</p>
              <h2 className="h2 rv" id="rec-t">Feito para o jeito<br />que você trabalha.</h2>
              <ul className="prio">{feats.map((f, i) => <li key={f.name} className="rv"><span>{String(i + 1).padStart(2, '0')}</span>{f.name}</li>)}</ul>
              <p className="eyebrow rv" style={{ marginTop: 72 }}>Jornada de trabalho</p>
              <Journey steps={s.journey} light />
            </div>
          </section>

          <section className="dark" aria-labelledby="money-t">
            <div className="wrap split">
              <div>
                <p className="eyebrow rv">Financeiro</p>
                <h2 className="h2 rv" id="money-t">{s.money.title}</h2>
                <p className="lead rv d1">{s.money.text}</p>
                <ul className="flist" style={{ columns: 1 }}>{s.money.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </div>
              <div className="focus-frame"><Frame active="Financeiro"><Finance /></Frame><p className="demo-note">Valores fictícios.</p></div>
            </div>
          </section>

          <section className="paper" aria-labelledby="plan-t">
            <div className="wrap rec-band">
              <div>
                <p className="eyebrow rv">Plano recomendado</p>
                <h2 className="h2 rv" id="plan-t">{plan.name}</h2>
                <p className="lead rv d1">{plan.desc}</p>
              </div>
              <div className="cta-row rv"><Link to={signupHref(s.plan, 0, s.slug)} className="btn btn-primary" onClick={() => track('plan_selected', { plano: s.plan, origem: 'recomendado', segmento: s.slug })}>Começar com o {plan.short} <Arrow /></Link></div>
            </div>
          </section>

          <Pricing recommended={s.plan} />
          <Security />
          <Faq extra={s.faq} />
          <Manifesto ctaHref={signupHref(s.plan, 0, s.slug)} />
          <div className="m-cta-space" aria-hidden="true" />
        </main>
        <Footer />
        <MobileCta href={signupHref(s.plan, 0, s.slug)} label={s.cta} />
      </div>
    </DemoProvider>
  )
}
