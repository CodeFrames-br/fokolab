import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './landing.css'
import { BRAND, PLAN, featureNames, reais } from '../config/commercial'
import { ALL_SEGMENT, PICKS, segmentBySlug, type Segment } from '../config/segments'
import { track } from '../lib/track'
import { Calendar, Commercial, Finance, FIN, Frame, INSIGHTS, Overview, PhoneToday, Production, Team, brl } from './Mock'
import {
  Arrow, DemoProvider, Faq, Footer, Header, Journey, Manifesto, MobileCta, Photo, Pricing, Security,
  captureCampaign, institutionalVideo, savePick, savedPick, signupHref, useDemo, useReveal, useSeo, type SolutionId,
} from './shared'

const pickSegment = (id: string | null): Segment | null => {
  const p = PICKS.find((x) => x.id === id)
  if (!p) return null
  return p.seg ? segmentBySlug(p.seg) ?? null : ALL_SEGMENT
}

/* 02 · Hero */
function Hero({ seg }: { seg: Segment | null }) {
  const demo = useDemo()
  return (
    <section className="dark lp-hero" id="topo">
      <div className="glow" aria-hidden="true" />
      <div className="wrap copy">
        <h1 className="h1 rv">Seu negócio<br />em <span className="accent focus-word">foco.</span></h1>
        <div className="rv d1">
          <p className="sub">{BRAND.signature}</p>
          <p className="txt">Do primeiro orçamento à última entrega. Organize clientes, projetos, produções, equipe e finanças com uma visão completa do seu negócio.</p>
          <div className="cta-row">
            <a href="#planos" className="btn btn-primary" onClick={() => track('cta_comecar', { origem: 'hero' })}>Começar agora <Arrow /></a>
            <button className="btn btn-ghost" onClick={demo.open}>Ver demonstração</button>
          </div>
        </div>
      </div>
      <div className="lp-stage">
        <div className="screen hero-in demo-swap" key={seg?.kind ?? 'geral'}><Frame><Overview kind={seg?.kind ?? 'all'} /></Frame></div>
        <div className="fade" aria-hidden="true" />
      </div>
    </section>
  )
}

/* 03 · O que você faz? */
function Identify({ pick, setPick }: { pick: string | null; setPick: (id: string | null) => void }) {
  const seg = pickSegment(pick)
  const segFeatures = seg ? seg.priorities.filter((n) => featureNames().includes(n)) : []
  return (
    <section className="white" id="para-voce" aria-labelledby="id-t">
      <div className="wrap">
        <p className="eyebrow rv">Para quem vive de criar</p>
        <h2 className="h2 rv" id="id-t">O que você faz?</h2>
        <p className="lead rv d1">Conheça o fokolab pela perspectiva do seu negócio.</p>
        <div className="picks rv" role="radiogroup" aria-label="Escolha sua área">
          {PICKS.map((p) => (
            <button key={p.id} role="radio" aria-checked={pick === p.id} onClick={() => setPick(pick === p.id ? null : p.id)}>{p.label}</button>
          ))}
        </div>
        {seg ? (
          <div className="persona demo-swap" key={pick} aria-live="polite">
            <div className="persona-head">
              <Photo k={seg.photo} className="persona-ph" sizes="(max-width: 960px) 100vw, 50vw" />
              <div>
                <p className="eyebrow">{seg.eyebrow}</p>
                <h3 className="h2 persona-t">{seg.headline.split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}</h3>
                <p className="lead">{seg.sub}</p>
                <ul className="pains-mini">{seg.pains.map((p) => <li key={p}>{p}</li>)}</ul>
              </div>
            </div>
            <div className="persona-body">
              <div className="focus-frame in"><Frame light active="Meu dia"><Overview kind={seg.kind} /></Frame><p className="demo-note">Dados fictícios, apenas para demonstração.</p></div>
              <div className="persona-side">
                <h4>O que mais vai ajudar você</h4>
                <ul className="feat">{segFeatures.map((f) => <li key={f}>{f}</li>)}</ul>
                <h4>Projetos como os seus</h4>
                <ul className="ex">{seg.examples.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
                <div className="rec-plan">
                  <span>Tudo incluído</span>
                  <b>{reais(PLAN.monthlyCents)}<small style={{ fontSize: 16, color: '#a1a1a6' }}>/mês</small></b>
                  <p>{seg.money.title}</p>
                  <div className="cta-row" style={{ marginTop: 16 }}>
                    <Link to={signupHref('mensal', 0, seg.slug || 'tudo')} className="btn btn-primary" onClick={() => track('plan_selected', { origem: 'perfil', segmento: pick })}>{seg.cta} <Arrow /></Link>
                    {seg.slug && <Link to={'/' + seg.slug} className="btn btn-ghost">Ver página completa</Link>}
                  </div>
                </div>
              </div>
            </div>
            <button className="back-all" onClick={() => setPick(null)}>← Voltar à visão geral</button>
          </div>
        ) : (
          <p className="pick-hint rv">Escolha uma opção para ver exemplos, telas e o plano mais indicado para você.</p>
        )}
      </div>
    </section>
  )
}

/* 04 · A dor */
const FRAGS: { t: string; s: string; x: string; y: string; dx: number; dy: number; r: number; keep?: boolean }[] = [
  { t: 'Briefing do cliente', s: 'WhatsApp · 23 mensagens', x: '-4%', y: '6%', dx: -60, dy: -30, r: -6 },
  { t: 'Planilha_financeiro_v7.xlsx', s: 'Editado há 3 semanas', x: '70%', y: '-4%', dx: 70, dy: -40, r: 5 },
  { t: 'Roteiro em revisão', s: 'Versão 4 · sem aprovação', x: '78%', y: '40%', dx: 80, dy: 10, r: 8 },
  { t: 'Proposta enviada', s: 'Sem resposta há 9 dias', x: '-6%', y: '58%', dx: -70, dy: 20, r: 4 },
  { t: 'Cobrança vence hoje', s: 'E-mail', x: '66%', y: '84%', dx: 60, dy: 40, r: -5, keep: true },
  { t: 'Entrega atrasada', s: 'Cliente perguntou 2 vezes', x: '14%', y: '90%', dx: -40, dy: 60, r: -8 },
]
const QUESTIONS = [
  'Quanto você tem para receber nos próximos três meses?',
  'Quais clientes realmente dão lucro?',
  'Quantas propostas estão esperando uma resposta?',
  'Sua equipe ainda consegue assumir novos projetos?',
  'Quais entregas estão em risco de atraso?',
  'Quanto do seu faturamento realmente sobra?',
]
export function useScrollProgress<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) { el?.style.setProperty('--p', '1'); return }
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect(), vh = window.innerHeight
      el.style.setProperty('--p', Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height * 0.7))).toFixed(3))
    }) }
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [])
  return ref
}
function Pain() {
  const vis = useScrollProgress<HTMLDivElement>()
  return (
    <section className="pain" aria-labelledby="dor">
      <div className="wrap inner">
        <p className="eyebrow rv">O problema</p>
        <h2 className="h2 rv" id="dor" style={{ maxWidth: 940 }}>Você está tão perto da operação que perdeu a visão do todo.</h2>
        <p className="lead rv d1">Entre reuniões, gravações, edições, atendimentos e entregas, sobra pouco tempo para entender como o seu negócio realmente está.</p>
        <div className="pain-visual" ref={vis}>
          <Photo k="editor" className="pain-ph" sizes="(max-width: 960px) 100vw, 1240px" />
          <div className="chaos" aria-hidden="true">
            {FRAGS.map((f) => (
              <div key={f.t} className={'frag' + (f.keep ? ' keep' : '')} style={{ left: f.x, top: f.y, ['--dx' as string]: f.dx + 'px', ['--dy' as string]: f.dy + 'px', ['--r' as string]: f.r + 'deg' }}>
                {f.t}<small>{f.s}</small>
              </div>
            ))}
          </div>
        </div>
        <ol className="qs">
          {QUESTIONS.map((q, i) => <li key={q} className="rv"><span>{String(i + 1).padStart(2, '0')}</span>{q}</li>)}
        </ol>
        <p className="close rv">Você deveria ter essas respostas em <span className="accent">poucos segundos.</span></p>
      </div>
    </section>
  )
}

/* 05 · Visão 360º */
const TABS: { k: string; label: string; insight: string; note: [string, string][] }[] = [
  { k: 'geral', label: 'Visão geral', insight: INSIGHTS[3], note: [['O seu dia em uma tela.', 'Tarefas, compromissos e projetos que pedem atenção hoje.'], ['Projetos com progresso visível.', 'Cada etapa concluída aparece na barra do projeto.']] },
  { k: 'comercial', label: 'Comercial', insight: INSIGHTS[0], note: [['Identifique propostas sem retorno.', 'Saiba quem precisa de um lembrete antes de perder o negócio.'], ['Funil do primeiro contato ao fechado.', 'Com valor estimado e próximo passo.']] },
  { k: 'financeiro', label: 'Financeiro', insight: INSIGHTS[2], note: [['Visualize suas receitas futuras.', 'Realizado e previsto lado a lado.'], ['Entenda o que sobra.', 'Faturamento, despesas e resultado do período.']] },
  { k: 'producao', label: 'Produção', insight: INSIGHTS[1], note: [['Do briefing ao dia de gravação.', 'Etapas claras dentro de cada projeto.'], ['Roteiro ou cronograma.', 'No casamento, o roteiro vira o cronograma do dia.']] },
  { k: 'agenda', label: 'Agenda', insight: '3 gravações e 1 casamento nesta semana.', note: [['Cada compromisso com a sua cor.', 'Captação, reunião, casamento e estúdio.'], ['Gravações entram sozinhas.', 'Marcou no projeto, apareceu na agenda.']] },
  { k: 'equipe', label: 'Equipe', insight: 'Lucas tem 2 edições para hoje.', note: [['Acompanhe a capacidade da equipe.', 'Tarefas por pessoa e por prazo.'], ['Comunicação sem ruído.', 'Um chat só do estúdio.']] },
]
function Vision() {
  const [tab, setTab] = useState('geral')
  const t = TABS.find((x) => x.k === tab)!
  const screen = { geral: <Overview />, comercial: <Commercial />, financeiro: <Finance />, producao: <Production />, agenda: <Calendar />, equipe: <Team /> }[tab]
  const active = { geral: 'Meu dia', comercial: 'CRM', financeiro: 'Financeiro', producao: 'Projetos', agenda: 'Agenda', equipe: 'Tarefas' }[tab]
  return (
    <section className="dark" id="visao" aria-labelledby="visao-t">
      <div className="wrap">
        <p className="eyebrow rv">Visão 360º</p>
        <h2 className="h2 rv" id="visao-t">Uma visão 360º<br />do seu negócio.</h2>
        <p className="lead rv d1">Entenda o que está acontecendo hoje, antecipe o que vem pela frente e tome decisões com mais segurança.</p>
        <div className="tabs" role="tablist" aria-label="Áreas do sistema">
          {TABS.map((x, i) => (
            <button key={x.k} role="tab" id={'tab-' + x.k} aria-selected={tab === x.k} aria-controls="demo-panel" onClick={() => setTab(x.k)}>
              <small>{String(i + 1).padStart(2, '0')}</small>{x.label}
            </button>
          ))}
        </div>
        <div className="demo" id="demo-panel" role="tabpanel" aria-labelledby={'tab-' + tab}>
          <div className="demo-swap focus-frame" key={tab}><Frame active={active}>{screen}</Frame></div>
          <div className="notes">
            <p className="insight demo-swap" key={'i' + tab}><i aria-hidden="true" />{t.insight}</p>
            {t.note.map(([b, s]) => <div key={b}><b>{b}</b><span>{s}</span></div>)}
            <p className="demo-note">Dados fictícios, apenas para demonstração.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* 06 · Demonstração */
function DemoSection() {
  const demo = useDemo()
  const steps = ['Conheça sua operação', 'Organize seus clientes', 'Acompanhe seus projetos', 'Planeje suas próximas produções', 'Distribua tarefas para sua equipe', 'Visualize seu financeiro', 'Conheça os planos']
  return (
    <section className="paper" id="demonstracao" aria-labelledby="demo-t">
      <div className="wrap demo-launch">
        <div>
          <p className="eyebrow rv">Demonstração</p>
          <h2 className="h2 rv" id="demo-t">Veja o fokolab<br />por dentro.</h2>
          <p className="lead rv d1">Um tour guiado de dois minutos pelas telas reais do sistema, com dados fictícios. Avance no seu ritmo.</p>
          <div className="cta-row rv"><button className="btn btn-ink" onClick={demo.open}>Começar demonstração <Arrow /></button></div>
          {institutionalVideo && <video className="inst-video" src={institutionalVideo.src} poster={institutionalVideo.poster} controls preload="none" />}
        </div>
        <ol className="demo-steps">{steps.map((s, i) => <li key={s} className="rv"><span>{String(i + 1).padStart(2, '0')}</span><button onClick={demo.open}>{s}</button></li>)}</ol>
      </div>
    </section>
  )
}

/* 07 · Soluções */
const SOL: Record<SolutionId, { tab: string; title: string; text: string; journey: string[]; benefits: string[]; cta: string; photo: 'reuniao' | 'casamento' | 'moda'; visual: JSX.Element }> = {
  conteudo: { tab: 'Conteúdo', title: 'Sua produção em foco.', text: 'Da primeira reunião com o cliente à aprovação do último conteúdo. Organize toda a rotina da sua agência.', journey: ['Cliente', 'Briefing', 'Planejamento', 'Roteiro', 'Gravação', 'Edição', 'Aprovação', 'Entrega'], benefits: ['Gestão de clientes', 'Produção de conteúdo', 'Briefings', 'Roteiros', 'Agenda de gravações', 'Tarefas e prazos', 'Gestão de equipe', 'Chat interno', 'Controle de entregas'], cta: 'Começar agora', photo: 'reuniao', visual: <Frame light active="Projetos"><Production /></Frame> },
  fotografia: { tab: 'Fotografia e casamentos', title: 'Cada história merece atenção. Cada detalhe também.', text: 'Um casamento pode ser fechado hoje e acontecer daqui a dois anos. Entre essas duas datas, existem dezenas de detalhes que precisam ser lembrados.', journey: ['Primeiro contato', 'Orçamento', 'Contrato', 'Parcelamentos', 'Pré-wedding', 'Briefing', 'Casamento', 'Pós-produção', 'Entrega'], benefits: ['Gestão de eventos', 'Agenda de ensaios', 'Questionário dos noivos', 'Cronograma do casamento', 'Controle de pagamentos', 'Equipe', 'Tarefas de pós-produção', 'Entregas'], cta: 'Começar agora', photo: 'casamento', visual: <Frame light active="Projetos"><Production wedding /></Frame> },
  tudo: { tab: 'Os dois', title: 'Dois universos. Uma gestão integrada.', text: 'Produza conteúdo para marcas durante a semana. Registre histórias nos finais de semana. Acompanhe tudo em um único lugar.', journey: ['Projeto empresarial', 'Casamento', 'Ensaio fotográfico', 'Gravação', 'Agenda compartilhada', 'Financeiro consolidado'], benefits: ['Conteúdo e casamentos na mesma conta', 'Calendário de conteúdo', 'Agenda unificada', 'Financeiro consolidado', 'Uma equipe para as duas operações'], cta: 'Começar agora', photo: 'moda', visual: <Frame light active="Agenda"><Calendar /></Frame> },
}
const SOL_IDS: SolutionId[] = ['conteudo', 'fotografia', 'tudo']
const LEGACY_HASH: Record<string, SolutionId> = { agency: 'conteudo', creative: 'conteudo', studio: 'fotografia', all: 'tudo', one: 'tudo' }
const fromHash = (): SolutionId | null => { const h = location.hash.slice(1); return (SOL_IDS as string[]).includes(h) ? (h as SolutionId) : LEGACY_HASH[h] ?? null }
function Solutions({ preferred }: { preferred?: SolutionId }) {
  const [s, setS] = useState<SolutionId>(() => fromHash() ?? preferred ?? 'conteudo')
  useEffect(() => { if (preferred) setS(preferred) }, [preferred])
  useEffect(() => {
    const on = () => { const h = fromHash(); if (h) setS(h) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const sol = SOL[s]
  return (
    <section className="white" id="solucoes" aria-labelledby="sol-t">
      <span id="conteudo" className="anchor" /><span id="fotografia" className="anchor" /><span id="tudo" className="anchor" /><span id="agency" className="anchor" /><span id="studio" className="anchor" /><span id="all" className="anchor" />
      <div className="wrap">
        <p className="eyebrow rv">Soluções</p>
        <h2 className="h2 rv" id="sol-t">Diferentes formas de criar.<br />Um fokolab para todas elas.</h2>
        <div className="seg-lp" role="tablist" aria-label="Soluções">
          {SOL_IDS.map((k) => <button key={k} role="tab" aria-selected={s === k} aria-pressed={s === k} onClick={() => { setS(k); history.replaceState(null, '', '#' + k) }}>{SOL[k].tab}</button>)}
        </div>
        <div className="sol demo-swap" key={s}>
          <div>
            <p className="eyebrow">Tudo no mesmo plano</p>
            <h3 className="h2" style={{ fontSize: 'clamp(34px, 4.4vw, 58px)' }}>{sol.title}</h3>
            <p className="lead2">{sol.text}</p>
            <Journey steps={sol.journey} light />
            <ul className="feat">{sol.benefits.map((b) => <li key={b}>{b}</li>)}</ul>
            <div className="cta-row"><Link to={signupHref()} className="btn btn-ink" onClick={() => track('plan_selected', { uso: s, origem: 'solucoes' })}>{sol.cta} <Arrow /></Link></div>
          </div>
          <div className="sol-visual">
            <Photo k={sol.photo} className="sol-ph" sizes="(max-width: 960px) 100vw, 50vw" />
            <div className="sol-screen focus-frame">{sol.visual}</div>
          </div>
        </div>
        <p className="demo-note">Interfaces com dados fictícios, apenas para demonstração.</p>
      </div>
    </section>
  )
}

/* 08 · Financeiro */
export function Money() {
  const [p, setP] = useState<keyof typeof FIN>('mes')
  const f = FIN[p]
  return (
    <section className="dark" id="financeiro" aria-labelledby="fin-t">
      <div className="wrap">
        <p className="eyebrow rv">Financeiro</p>
        <h2 className="h2 rv" id="fin-t">Você sabe quanto faturou.<br />Mas sabe quanto <span className="accent">ganhou?</span></h2>
        <p className="lead rv d1">Uma agenda cheia pode esconder um negócio pouco lucrativo. Entenda para onde seu dinheiro está indo, quanto tem para receber e quais projetos realmente valem a pena.</p>
        <div className="tabs" role="tablist" aria-label="Período">
          {(Object.keys(FIN) as (keyof typeof FIN)[]).map((k) => <button key={k} role="tab" aria-selected={p === k} onClick={() => setP(k)}>{FIN[k].label}</button>)}
        </div>
        <div className="fin" aria-live="polite">
          <div><small>Faturamento</small><b>{brl(f.rev)}</b><em>Realizado {brl(f.rev - f.rec)} · previsto {brl(f.rec)}</em></div>
          <div><small>Despesas</small><b>{brl(f.exp)}</b></div>
          <div><small>Resultado</small><b className="pos">{brl(f.rev - f.exp)}</b></div>
          <div><small>A receber</small><b>{brl(f.rec)}</b><em className="late">{brl(f.late)} em atraso</em></div>
        </div>
        <div className="focus-frame demo-swap" key={p}><Frame active="Financeiro"><Finance period={p} /></Frame></div>
        <p className="demo-note">Valores fictícios, apenas para demonstração.</p>
        <p className="close h3 rv" style={{ marginTop: 64 }}>Mais previsibilidade para planejar.<br /><span className="muted">Mais segurança para crescer.</span></p>
      </div>
    </section>
  )
}

/* 09 · Equipe */
export function TeamSection() {
  return (
    <section className="white" id="equipe" aria-labelledby="eq-t">
      <div className="wrap">
        <p className="eyebrow rv">Gestão de equipe</p>
        <h2 className="h2 rv" id="eq-t">Seu negócio precisa funcionar mesmo quando você está criando.</h2>
        <p className="lead rv d1">Enquanto você está em uma gravação, fotografando um casamento ou reunido com um cliente, sua equipe sabe exatamente o que precisa fazer.</p>
        <div className="team-comp">
          <Photo k="set" className="team-ph" sizes="(max-width: 960px) 100vw, 60vw" />
          <div className="team-desk focus-frame"><Frame light active="Tarefas"><Team /></Frame></div>
          <div className="team-phone"><PhoneToday /></div>
        </div>
        <p className="h3 rv" style={{ marginTop: 56 }}>Cada pessoa acessa aquilo que precisa para trabalhar.</p>
        <div className="roles">
          <div className="rv"><b>Editor</b><span>Visualiza suas tarefas e prazos.</span></div>
          <div className="rv"><b>Fotógrafo</b><span>Acompanha eventos e compromissos.</span></div>
          <div className="rv"><b>Designer</b><span>Recebe demandas e entregas.</span></div>
          <div className="rv"><b>Gestor</b><span>Acompanha toda a operação.</span></div>
        </div>
        <p className="demo-note">Hoje existem dois níveis de acesso: dono e equipe. A equipe não vê orçamentos, valores nem o Financeiro.</p>
      </div>
    </section>
  )
}

/* 10 · Jornada de trabalho */
const WORK: [string, string][] = [['Primeiro contato', 'CRM'], ['Orçamento', 'Aprovação online'], ['Contrato', 'Parcelas'], ['Projeto', 'Etapas'], ['Briefing', 'Por projeto'], ['Roteiro ou cronograma', 'Por tipo'], ['Gravação', 'Agenda'], ['Edição', 'Fila'], ['Aprovação', 'Link do cliente'], ['Entrega', 'Arquivos'], ['Cobrança', 'Pix']]
function WorkJourney() {
  return (
    <section className="dark work" aria-labelledby="work-t">
      <div className="wrap">
        <p className="eyebrow rv">Jornada de trabalho</p>
        <h2 className="h2 rv" id="work-t">Do primeiro orçamento<br />à última entrega.</h2>
        <p className="lead rv d1">Cada etapa do seu trabalho tem um lugar no fokolab. E uma leva à próxima.</p>
        <ol className="work-line">
          {WORK.map(([t, m], i) => <li key={t} className="rv" style={{ transitionDelay: `${i * 0.04}s` }}><span>{String(i + 1).padStart(2, '0')}</span><b>{t}</b><em>{m}</em></li>)}
        </ol>
      </div>
    </section>
  )
}

/* 11 · História */
function Story() {
  return (
    <section className="story" aria-labelledby="story-t">
      <Photo k="videomaker" className="story-ph" />
      <div className="wrap story-copy">
        <p className="eyebrow rv">Nossa história</p>
        <h2 className="h2 rv" id="story-t">{BRAND.concept}</h2>
        <div className="story-text rv d1">
          <p>O fokolab nasceu dentro de uma agência, entre gravações, reuniões, prazos apertados e dezenas de projetos acontecendo ao mesmo tempo.</p>
          <p>Conhecemos a dificuldade de organizar clientes, acompanhar entregas, administrar uma equipe e ainda encontrar tempo para fazer aquilo que nos trouxe até aqui.</p>
          <p className="big">Criar.</p>
          <p>Foi dessa experiência que nasceu o fokolab. Uma plataforma pensada para a realidade de quem transforma criatividade em negócio.</p>
        </div>
      </div>
    </section>
  )
}

export default function Landing() {
  const [pick, setPickState] = useState<string | null>(() => (typeof window === 'undefined' ? null : savedPick()))
  const seg = pickSegment(pick)
  const setPick = (id: string | null) => {
    setPickState(id); savePick(id)
    if (id) track('segment_selected', { segmento: id })
  }
  useSeo({ title: 'Fokolab — Gestão para agências, fotógrafos e estúdios', description: 'Seu negócio em foco. A plataforma de gestão para quem vive de criar: clientes, projetos, produção, equipe e financeiro em um só lugar.', path: '/' })
  useEffect(() => { captureCampaign(); track('landing_view', { pagina: 'home' }) }, [])
  useReveal([pick])
  return (
    <DemoProvider>
      <div className="lp">
        <a href="#para-voce" className="skip">Pular para o conteúdo</a>
        <Header home />
        <main>
          <Hero seg={seg} />
          <Identify pick={pick} setPick={setPick} />
          <Pain />
          <Vision />
          <DemoSection />
          <Solutions preferred={seg ? (seg.kind === 'agency' ? 'conteudo' : seg.kind === 'studio' ? 'fotografia' : 'tudo') : undefined} />
          <Money />
          <TeamSection />
          <WorkJourney />
          <Story />
          <Pricing />
          <Security />
          <Faq extra={seg?.faq} />
          <Manifesto />
          <div className="m-cta-space" aria-hidden="true" />
        </main>
        <Footer home />
        <MobileCta href={seg ? signupHref('mensal', 0, seg.slug || 'tudo') : '#planos'} />
      </div>
    </DemoProvider>
  )
}
