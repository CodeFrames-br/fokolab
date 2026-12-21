import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './landing.css'
import { ANNUAL, BRAND, FEATURES, PLANS, SEAT, type Slug } from '../config/commercial'
import { track } from '../lib/track'
import { Calendar, Commercial, Finance, FIN, Frame, Overview, PhoneToday, Production, Team, brl } from './Mock'

const reais = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })
const Arrow = () => <span className="arrow" aria-hidden="true">↗</span>
const Soon = () => <span className="soon">Em breve</span>

/* ── Comportamentos: revelação por foco, cabeçalho e progresso de rolagem ── */
function useLanding() {
  useEffect(() => {
    document.title = 'Fokolab — Gestão para agências, fotógrafos e estúdios'
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.18 })
    document.querySelectorAll('.lp .rv, .lp .focus-frame, .lp .conv').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

function Header() {
  const [solid, setSolid] = useState(false)
  const [drop, setDrop] = useState(false)
  const [menu, setMenu] = useState(false)
  useEffect(() => {
    const on = () => setSolid(window.scrollY > window.innerHeight * 0.75)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [menu])
  const go = () => { setMenu(false); setDrop(false) }
  return (
    <header className={'lp-head' + (solid ? ' solid' : '')}>
      <div className="wrap bar">
        <a href="#topo" className="lp-logo" aria-label="fokolab, início">foko<b>lab</b>.</a>
        <nav className="lp-nav" aria-label="Seções">
          <a href="#visao">Visão geral</a>
          <div className="lp-drop" onMouseLeave={() => setDrop(false)}>
            <button aria-expanded={drop} aria-haspopup="true" onClick={() => setDrop(!drop)} onMouseEnter={() => setDrop(true)}>Soluções</button>
            {drop && (
              <div className="lp-drop-menu" role="menu">
                {PLANS.map((p) => <a role="menuitem" key={p.slug} href={'#' + p.slug} onClick={go}><b>{p.name}</b><span>{p.audience}</span></a>)}
              </div>
            )}
          </div>
          <a href="#funcionalidades">Funcionalidades</a>
          <a href="#planos">Planos</a>
          <a href="#duvidas">Dúvidas</a>
        </nav>
        <div className="right">
          <Link to="/login" className="enter">Entrar</Link>
          <a href="#planos" className="btn btn-primary btn-sm" onClick={() => track('cta_comecar', { origem: 'header' })}>Começar agora <Arrow /></a>
          <button className="lp-burger" aria-label="Abrir menu" aria-expanded={menu} onClick={() => setMenu(true)}><span /><span /></button>
        </div>
      </div>
      {menu && (
        <div className="lp-mobile" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="top"><span className="lp-logo">foko<b style={{ color: 'var(--blue)' }}>lab</b>.</span><button className="btn btn-ghost btn-sm" onClick={() => setMenu(false)}>Fechar</button></div>
          <nav>
            <a href="#visao" onClick={go}>Visão geral</a>
            <a href="#solucoes" onClick={go}>Soluções</a>
            {PLANS.map((p) => <a key={p.slug} className="sub" href={'#' + p.slug} onClick={go}>{p.name}</a>)}
            <a href="#funcionalidades" onClick={go}>Funcionalidades</a>
            <a href="#planos" onClick={go}>Planos</a>
            <a href="#duvidas" onClick={go}>Dúvidas</a>
          </nav>
          <div className="cta-row">
            <Link to="/login" className="btn btn-ghost">Entrar</Link>
            <a href="#planos" className="btn btn-primary" onClick={() => { go(); track('cta_comecar', { origem: 'menu' }) }}>Começar agora</a>
          </div>
        </div>
      )}
    </header>
  )
}

function Hero() {
  return (
    <section className="dark lp-hero" id="topo">
      <div className="glow" aria-hidden="true" />
      <div className="wrap copy">
        <h1 className="h1 rv">Seu negócio<br />em <span className="accent">foco.</span></h1>
        <div className="rv d1">
          <p className="sub">{BRAND.signature}</p>
          <p className="txt">Projetos, produções, agenda e equipe, com clientes e finanças chegando em breve. Tudo o que você precisa para gerir seu negócio criativo em um só lugar.</p>
          <div className="cta-row">
            <a href="#planos" className="btn btn-primary" onClick={() => track('cta_comecar', { origem: 'hero' })}>Começar agora <Arrow /></a>
            <a href="#visao" className="btn btn-ghost" onClick={() => track('cta_demonstracao')}>Ver demonstração</a>
          </div>
        </div>
      </div>
      <div className="lp-stage">
        <div className="screen hero-in"><Frame><Overview /></Frame></div>
        <div className="fade" aria-hidden="true" />
      </div>
    </section>
  )
}

const FRAGS: { t: string; s: string; x: string; y: string; dx: number; dy: number; r: number; keep?: boolean }[] = [
  { t: 'Briefing do cliente', s: 'WhatsApp · 23 mensagens', x: '4%', y: '8%', dx: -60, dy: -30, r: -6 },
  { t: 'Planilha_financeiro_v7.xlsx', s: 'Editado há 3 semanas', x: '68%', y: '6%', dx: 70, dy: -40, r: 5 },
  { t: 'Gravação sábado?', s: 'Bloco de notas', x: '80%', y: '34%', dx: 80, dy: 10, r: 8 },
  { t: 'Proposta enviada', s: 'Sem resposta há 9 dias', x: '2%', y: '46%', dx: -70, dy: 20, r: 4 },
  { t: 'Cobrança vence hoje', s: 'E-mail', x: '72%', y: '62%', dx: 60, dy: 40, r: -5, keep: true },
  { t: 'Roteiro final (2).docx', s: 'Downloads', x: '10%', y: '78%', dx: -40, dy: 60, r: -8 },
]
const QUESTIONS = [
  'Quanto você tem para receber nos próximos três meses?',
  'Quais clientes realmente dão lucro?',
  'Quantas propostas estão esperando uma resposta?',
  'Sua equipe ainda consegue assumir novos projetos?',
  'Quais entregas estão em risco de atraso?',
  'Quanto do seu faturamento realmente sobra?',
]
function Pain() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) { el?.style.setProperty('--p', '1'); return }
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect(), vh = window.innerHeight
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height * 0.6)))
      el.style.setProperty('--p', p.toFixed(3))
    }) }
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [])
  return (
    <section className="pain" ref={ref} aria-labelledby="dor">
      <div className="chaos" aria-hidden="true">
        {FRAGS.map((f) => (
          <div key={f.t} className={'frag' + (f.keep ? ' keep' : '')} style={{ left: f.x, top: f.y, ['--dx' as string]: f.dx + 'px', ['--dy' as string]: f.dy + 'px', ['--r' as string]: f.r + 'deg' }}>
            {f.t}<small>{f.s}</small>
          </div>
        ))}
      </div>
      <div className="wrap inner">
        <p className="eyebrow rv">O problema</p>
        <h2 className="h2 rv" id="dor" style={{ maxWidth: 940 }}>Você está tão perto da operação que perdeu a visão do todo.</h2>
        <p className="lead rv d1">Entre reuniões, gravações, edições, atendimentos e entregas, sobra pouco tempo para entender como o seu negócio realmente está.</p>
        <ol className="qs">
          {QUESTIONS.map((q, i) => <li key={q} className="rv"><span>{String(i + 1).padStart(2, '0')}</span>{q}</li>)}
        </ol>
        <p className="close rv">Você deveria ter essas respostas em <span className="accent">poucos segundos.</span></p>
      </div>
    </section>
  )
}

const TABS: { k: string; label: string; soon?: boolean; note: [string, string][] }[] = [
  { k: 'geral', label: 'Visão geral', note: [['O seu dia em uma tela.', 'Tarefas, compromissos e projetos que pedem atenção hoje.'], ['Projetos com progresso visível.', 'Cada etapa concluída aparece na barra do projeto.']] },
  { k: 'comercial', label: 'Comercial', soon: true, note: [['Identifique propostas sem retorno.', 'Saiba quem precisa de um lembrete antes de perder o negócio.'], ['Funil do primeiro contato ao fechado.', 'Com valor estimado e próximo passo.']] },
  { k: 'financeiro', label: 'Financeiro', soon: true, note: [['Visualize suas receitas futuras.', 'Realizado e previsto lado a lado.'], ['Entenda o que sobra.', 'Faturamento, despesas e resultado do período.']] },
  { k: 'producao', label: 'Produção', note: [['Do briefing ao dia de gravação.', 'Quatro etapas claras dentro de cada projeto.'], ['Roteiro ou cronograma.', 'No casamento, o roteiro vira o cronograma do dia.']] },
  { k: 'agenda', label: 'Agenda', note: [['Cada captação com a sua cor.', 'Business, reunião, casamento e estúdio.'], ['Gravações entram sozinhas.', 'Marcou no projeto, apareceu na agenda.']] },
  { k: 'equipe', label: 'Equipe', note: [['Acompanhe a capacidade da sua equipe.', 'Tarefas por pessoa e por prazo.'], ['Comunicação sem ruído.', 'Um chat só do estúdio.']] },
]
function Vision() {
  const [tab, setTab] = useState('geral')
  const t = TABS.find((x) => x.k === tab)!
  const screen = { geral: <Overview />, comercial: <Commercial />, financeiro: <Finance />, producao: <Production />, agenda: <Calendar />, equipe: <Team /> }[tab]
  const active = { geral: 'Meu dia', comercial: 'CRM', financeiro: 'Financeiro', producao: 'Projetos', agenda: 'Agenda', equipe: 'Tarefas' }[tab]
  return (
    <section className="dark" id="visao" aria-labelledby="visao-t">
      <div className="wrap">
        <p className="eyebrow rv">Visão geral</p>
        <h2 className="h2 rv" id="visao-t">Uma visão 360º<br />do seu negócio.</h2>
        <p className="lead rv d1">Do primeiro contato com o cliente ao último pagamento. Acompanhe cada etapa da sua operação e tome decisões com mais segurança.</p>
        <div className="tabs" role="tablist" aria-label="Áreas do sistema">
          {TABS.map((x, i) => (
            <button key={x.k} role="tab" aria-selected={tab === x.k} aria-controls="demo-panel" onClick={() => setTab(x.k)}>
              <small>{String(i + 1).padStart(2, '0')}</small>{x.label}
            </button>
          ))}
        </div>
        <div className="demo" id="demo-panel" role="tabpanel" aria-label={t.label}>
          <div className="demo-swap focus-frame" key={tab} style={{ position: 'relative' }}>
            <Frame active={active}>{screen}</Frame>
            {t.soon && <span className="soon mk-preview">Prévia · Em breve</span>}
          </div>
          <div className="notes">
            {t.note.map(([b, s]) => <div key={b}><b>{b}</b><span>{s}</span></div>)}
            <p className="demo-note">Dados fictícios, apenas para demonstração.{t.soon ? ' Este módulo está em desenvolvimento.' : ''}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

const SOL: Record<Slug, { tab: string; title: string; lines: string[]; after: string; cta: string; visual: JSX.Element }> = {
  agency: { tab: 'Agências e produtoras', title: 'Sua produção em foco.', lines: ['Quantos vídeos precisam ser editados esta semana?', 'Quem está responsável pela próxima gravação?', 'Qual cliente ainda precisa aprovar o material?'], after: 'Tenha essas respostas sem precisar mandar uma mensagem.', cta: 'Conhecer o Agency', visual: <Frame light active="Projetos"><Production /></Frame> },
  studio: { tab: 'Fotografia e casamento', title: 'Cada história merece atenção. Cada detalhe também.', lines: ['Um casamento pode ser fechado hoje e acontecer daqui a dois anos. Entre essas duas datas, existem dezenas de detalhes que precisam ser lembrados.'], after: 'O fokolab acompanha cada etapa dessa história.', cta: 'Conhecer o Studio', visual: <Frame light active="Projetos"><Production wedding /></Frame> },
  all: { tab: 'Quero os dois', title: 'Dois universos. Uma gestão integrada.', lines: ['Produza conteúdo para marcas durante a semana.', 'Registre histórias nos finais de semana.', 'Acompanhe tudo em um único lugar.'], after: '', cta: 'Conhecer o fokolab completo', visual: <Frame light active="Agenda"><Calendar /></Frame> },
}
function Solutions() {
  const initial = (): Slug => { const h = location.hash.slice(1); return h === 'studio' || h === 'all' ? h : 'agency' }
  const [s, setS] = useState<Slug>(initial)
  useEffect(() => {
    const on = () => { const h = location.hash.slice(1); if (h === 'agency' || h === 'studio' || h === 'all') setS(h) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const pick = (v: Slug) => { setS(v); history.replaceState(null, '', '#' + v); track(('select_' + v) as 'select_agency') }
  const sol = SOL[s], plan = PLANS.find((p) => p.slug === s)!
  const feats = FEATURES.filter((f) => f.modules.includes(s)).slice(0, 10)
  return (
    <section className="white" id="solucoes" aria-labelledby="sol-t">
      <span id="agency" /><span id="studio" /><span id="all" />
      <div className="wrap">
        <p className="eyebrow rv">Soluções</p>
        <h2 className="h2 rv" id="sol-t">Diferentes formas de criar.<br />Um fokolab para cada uma delas.</h2>
        <p className="lead rv d1">Escolha as ferramentas que fazem sentido para a sua rotina.</p>
        <div className="seg-lp" role="group" aria-label="Escolha seu tipo de negócio">
          {(Object.keys(SOL) as Slug[]).map((k) => <button key={k} aria-pressed={s === k} onClick={() => pick(k)}>{SOL[k].tab}</button>)}
        </div>
        <div className="sol demo-swap" key={s}>
          <div>
            <p className="eyebrow">{plan.name}</p>
            <h3 className="h2" style={{ fontSize: 'clamp(34px, 4.4vw, 58px)' }}>{sol.title}</h3>
            <blockquote>{sol.lines.map((l) => <p key={l}>{l}</p>)}</blockquote>
            {sol.after && <p className="lead2">{sol.after}</p>}
            <ul className="feat">{feats.map((f) => <li key={f.name}>{f.name}{f.status === 'soon' && <Soon />}</li>)}</ul>
            <div className="cta-row"><Link to={`/cadastro?plano=${s}`} className="btn btn-ink" onClick={() => track('cta_comecar', { origem: 'solucoes', plano: s })}>{sol.cta} <Arrow /></Link></div>
          </div>
          <div className="visual focus-frame">{sol.visual}<p className="demo-note">Dados fictícios, apenas para demonstração.</p></div>
        </div>
      </div>
    </section>
  )
}

function Money() {
  const [p, setP] = useState<keyof typeof FIN>('mes')
  const f = FIN[p]
  return (
    <section className="dark" id="financeiro" aria-labelledby="fin-t">
      <div className="wrap">
        <p className="eyebrow rv">Financeiro <Soon /></p>
        <h2 className="h2 rv" id="fin-t">Você sabe quanto faturou.<br />Mas sabe quanto <span className="accent">ganhou?</span></h2>
        <p className="lead rv d1">Uma agenda cheia pode esconder um negócio pouco lucrativo. Entenda para onde seu dinheiro está indo, quanto tem para receber e quais projetos realmente valem a pena.</p>
        <div className="tabs" role="tablist" aria-label="Período">
          {(Object.keys(FIN) as (keyof typeof FIN)[]).map((k) => <button key={k} role="tab" aria-selected={p === k} onClick={() => setP(k)}>{FIN[k].label}</button>)}
        </div>
        <div className="fin" aria-live="polite">
          <div><small>Faturamento</small><b>{brl(f.rev)}</b></div>
          <div><small>Despesas</small><b>{brl(f.exp)}</b></div>
          <div><small>Resultado</small><b className="pos">{brl(f.rev - f.exp)}</b></div>
          <div><small>A receber</small><b>{brl(f.rec)}</b></div>
        </div>
        <div className="focus-frame demo-swap" key={p} style={{ position: 'relative' }}><Frame active="Financeiro"><Finance period={p} /></Frame><span className="soon mk-preview">Prévia · Em breve</span></div>
        <p className="demo-note">Valores fictícios. O módulo financeiro está em desenvolvimento.</p>
        <ul className="flist">
          {['Fluxo de caixa', 'Receitas recorrentes', 'Contas a pagar', 'Contas a receber', 'Parcelamentos', 'Inadimplência', 'Projeções financeiras', 'Rentabilidade'].map((x) => <li key={x}>{x}</li>)}
        </ul>
        <p className="close h3 rv" style={{ marginTop: 64 }}>Mais previsibilidade para planejar.<br /><span className="muted">Mais segurança para crescer.</span></p>
      </div>
    </section>
  )
}

function TeamSection() {
  return (
    <section className="white" id="equipe" aria-labelledby="eq-t">
      <div className="wrap">
        <p className="eyebrow rv">Equipe</p>
        <h2 className="h2 rv" id="eq-t">Seu negócio precisa funcionar mesmo quando você está criando.</h2>
        <p className="lead rv d1">Enquanto você está em uma gravação, fotografando um casamento ou reunido com um cliente, sua equipe sabe exatamente o que precisa fazer.</p>
        <div className="team">
          <div className="focus-frame"><Frame light active="Tarefas"><Team /></Frame></div>
          <PhoneToday />
        </div>
        <div className="roles">
          <div><b>Dono</b><span>Vê toda a operação, valores e configurações do estúdio.</span></div>
          <div><b>Editor</b><span>Acompanha suas tarefas, prazos e as próximas gravações.</span></div>
          <div><b>Fotógrafo</b><span>Vê os próximos eventos, locais e o cronograma do dia.</span></div>
          <div><b>Atendimento</b><span>Acompanha projetos, briefings e a agenda com clientes.</span></div>
        </div>
        <p className="demo-note">Hoje existem dois níveis de acesso: dono e equipe. A equipe não vê orçamentos, valores nem financeiro.</p>
      </div>
    </section>
  )
}

const TOOLS: [string, number, number][] = [['Planilhas', -360, -140], ['Calendários', -120, -170], ['Mensagens', 220, -150], ['Documentos', 380, -40], ['Propostas', -400, 40], ['Contratos', 320, 120], ['Tarefas', -220, 150], ['Anotações', 60, 175], ['Financeiro', -40, -40]]
function Converge() {
  return (
    <section className="dark" id="funcionalidades" aria-labelledby="conv-t">
      <div className="wrap" style={{ textAlign: 'center' }}>
        <h2 className="h2 rv" id="conv-t" style={{ maxWidth: 900, marginInline: 'auto' }}>Quantas ferramentas você precisa abrir para começar o dia?</h2>
        <div className="conv" aria-hidden="true">
          {TOOLS.map(([t, x, y]) => <span key={t} className="tool" style={{ ['--x' as string]: `min(${x}px, ${x / 4.4}vw)`, ['--y' as string]: y + 'px' }}>{t}</span>)}
          <div className="core">foko<b>lab</b>.</div>
        </div>
        <p className="h3 rv">Menos ferramentas espalhadas.<br /><span className="muted">Mais controle sobre o seu negócio.</span></p>
        <ul className="flist" style={{ textAlign: 'left', marginTop: 72 }}>
          {FEATURES.map((f) => <li key={f.name}>{f.name} {f.status === 'soon' && <Soon />}</li>)}
        </ul>
      </div>
    </section>
  )
}

function Pricing() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { track('view_planos'); io.disconnect() } }, { threshold: 0.3 })
    io.observe(el); return () => io.disconnect()
  }, [])
  const has = (slug: Slug, f: (typeof FEATURES)[number]) => f.modules.includes(slug)
  return (
    <section id="planos" ref={ref} aria-labelledby="pl-t">
      <div className="wrap">
        <p className="eyebrow rv">Planos</p>
        <h2 className="h2 rv" id="pl-t">Pague pelo que você precisa.</h2>
        <p className="lead rv d1">Seu negócio pode crescer. Seu plano acompanha.</p>
        {ANNUAL && <div />}
        <div className="plans">
          {PLANS.map((p) => (
            <div key={p.slug} className={'plan rv' + (p.highlight ? ' hl' : '')}>
              <div className="tag">{p.highlight ? 'Agency e Studio juntos' : '\u00a0'}</div>
              <h3>{p.name}</h3>
              <p className="aud">{p.audience}</p>
              <div className="price">{p.monthlyCents != null ? <>{reais(p.monthlyCents)}<small className="per"> /mês</small></> : <small>Consultar condições</small>}</div>
              <p className="aud" style={{ margin: 0 }}>{p.desc}</p>
              <ul>{p.includes.map((i) => <li key={i}>{i}</li>)}</ul>
              <Link to={`/cadastro?plano=${p.slug}`} className={'btn ' + (p.highlight ? 'btn-primary' : 'btn-ink')} onClick={() => track('cta_comecar', { origem: 'planos', plano: p.slug })}>Começar com o {p.short} <Arrow /></Link>
            </div>
          ))}
        </div>
        <p className="demo-note" style={{ fontSize: 14 }}>{SEAT.label}: {reais(SEAT.priceCents)}/mês por pessoa, até {SEAT.max} acessos. Você pode trocar de plano depois, nas Configurações.</p>
        <details className="compare">
          <summary>Comparar planos em detalhe</summary>
          <div className="cmp-wrap">
            <table className="cmp">
              <thead><tr><th scope="col">Recurso</th>{PLANS.map((p) => <th scope="col" key={p.slug}>{p.short}</th>)}</tr></thead>
              <tbody>{FEATURES.map((f) => (
                <tr key={f.name}><td>{f.name} {f.status === 'soon' && <Soon />}</td>
                  {PLANS.map((p) => <td key={p.slug} className={has(p.slug, f) ? 'y' : 'n'}>{has(p.slug, f) ? '●' : '—'}<span className="sr-only" style={{ position: 'absolute', left: -9999 }}>{has(p.slug, f) ? 'Incluído' : 'Não incluído'}</span></td>)}
                </tr>
              ))}</tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
  )
}

const FAQ: [string, string][] = [
  ['Para quem é o fokolab?', 'Para quem vive de criar: agências, produtoras, social medias, filmmakers, videomakers, fotógrafos e estúdios de casamento, de quem trabalha sozinho a equipes pequenas.'],
  ['Posso contratar apenas um módulo?', 'Sim. O Agency atende agências, produtoras e produção de conteúdo. O Studio atende fotografia, ensaios, eventos e casamentos. Você escolhe só o que precisa.'],
  ['Qual a diferença entre Agency e Studio?', 'Os dois têm agenda, projetos, tarefas e equipe. No Agency, cada projeto tem roteiros por vídeo. No Studio, os projetos de casamento têm o questionário dos noivos e o cronograma do dia.'],
  ['Posso contratar os dois módulos?', 'Sim. O fokolab All junta Agency e Studio na mesma conta, com uma agenda e uma equipe só.'],
  ['Funciona para quem trabalha sozinho?', 'Sim. Você pode usar sozinho e adicionar pessoas da equipe quando precisar.'],
  ['Posso adicionar minha equipe?', `Sim. O dono cadastra cada pessoa com e-mail e senha inicial. Cada acesso extra custa ${reais(SEAT.priceCents)}/mês, até ${SEAT.max} pessoas. A equipe não vê orçamentos, valores nem financeiro.`],
  ['Consigo acessar pelo celular?', 'Sim. O fokolab funciona no navegador do celular e do computador. No iPhone e no Mac você pode adicioná-lo à tela de início ou ao Dock e usar como um app.'],
  ['Posso mudar de plano depois?', 'Sim. O dono troca de plano a qualquer momento em Configurações.'],
  ['Como funciona a gestão financeira?', 'O módulo financeiro está em desenvolvimento. Ele vai reunir faturamento, despesas, resultado, contas a receber e cobranças por Pix.'],
]
function Faq() {
  return (
    <section className="white" id="duvidas" aria-labelledby="faq-t">
      <div className="wrap">
        <h2 className="h2 rv" id="faq-t">Ainda tem dúvidas?</h2>
        <div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </div>
    </section>
  )
}

function Manifesto() {
  return (
    <section className="dark manifesto" aria-labelledby="man-t">
      <div className="ring" aria-hidden="true" />
      <div className="wrap" style={{ position: 'relative' }}>
        <div className="poem rv">
          <p>Você começou porque amava criar.</p>
          <p className="lines">Fotografar.<br />Filmar.<br />Desenhar.<br />Contar histórias.</p>
          <p>Com o tempo, vieram os contratos, as cobranças, os prazos, as planilhas e as responsabilidades.</p>
          <p>E aquilo que você mais amava fazer começou a disputar espaço com tudo o que precisava resolver.</p>
          <p className="lines">Criamos o fokolab para devolver esse espaço a você.</p>
        </div>
        <h2 className="h1 rv" id="man-t" style={{ marginTop: 56 }}>Volte a focar<br />no que você <span className="accent">ama.</span></h2>
        <div className="cta-row rv"><a href="#planos" className="btn btn-primary" onClick={() => track('cta_comecar', { origem: 'manifesto' })}>Começar agora <Arrow /></a></div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="lp-foot">
      <div className="wrap">
        <p className="big" aria-label="fokolab">foko<b>lab</b>.</p>
        <p className="muted" style={{ fontSize: 19, marginTop: 16, color: '#a1a1a6' }}>{BRAND.tagline}</p>
        <div className="cols">
          <div><p style={{ margin: 0, color: '#a1a1a6', maxWidth: 280 }}>{BRAND.signature}</p></div>
          <div><h4>Produto</h4><ul><li><a href="#visao">Visão geral</a></li><li><a href="#funcionalidades">Funcionalidades</a></li><li><a href="#planos">Planos</a></li></ul></div>
          <div><h4>Soluções</h4><ul>{PLANS.map((p) => <li key={p.slug}><a href={'#' + p.slug}>{p.short}</a></li>)}</ul></div>
          <div><h4>Acesso</h4><ul><li><Link to="/login">Entrar</Link></li><li><Link to="/cadastro">Criar conta</Link></li></ul></div>
        </div>
        <p className="fine">© {new Date().getFullYear()} fokolab</p>
      </div>
    </footer>
  )
}

export default function Landing() {
  useLanding()
  return (
    <div className="lp">
      <a href="#visao" className="btn btn-primary btn-sm" style={{ position: 'absolute', left: -9999 }} onFocus={(e) => (e.currentTarget.style.left = '12px')} onBlur={(e) => (e.currentTarget.style.left = '-9999px')}>Pular para o conteúdo</a>
      <Header />
      <main>
        <Hero />
        <Pain />
        <Vision />
        <Solutions />
        <Money />
        <TeamSection />
        <Converge />
        <Pricing />
        <Faq />
        <Manifesto />
      </main>
      <Footer />
    </div>
  )
}
