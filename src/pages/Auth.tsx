import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ANNUAL_PER_MONTH, ANNUAL_SAVING, PLAN, SEAT, TRIAL_DAYS, clampExtras, parsePeriod, periodTotal, reais, type Period } from '../config/commercial'
import { segmentBySlug } from '../config/segments'
import { track } from '../lib/track'
import { supabase, teamAuth } from '../lib/supabase'
import { captureCampaign, campaign } from '../lib/campaign'
import '../landing/landing.css'

export default function Auth({ mode }: { mode: 'entrar' | 'criar' }) {
  return mode === 'criar' ? <Signup /> : <Login />
}

function Login() {
  const [f, setF] = useState({ email: '', password: '' })
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  async function run(fn: () => Promise<void>) {
    setErr(''); setInfo(''); setBusy(true)
    try { await fn() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const login = (e: FormEvent) => { e.preventDefault(); run(async () => {
    const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password })
    if (error) throw new Error('E-mail ou senha incorretos.')
  }) }
  const forgot = () => run(async () => {
    if (!f.email.trim()) throw new Error('Digite seu e-mail acima primeiro.')
    const { error } = await supabase.auth.resetPasswordForEmail(f.email.trim(), { redirectTo: location.origin + '/app/ajustes' })
    if (error) throw new Error('Não foi possível enviar agora. Tente em alguns minutos.')
    setInfo('Enviamos um link para criar uma nova senha.')
  })
  return (
    <div className="gate">
      <div className="glow" aria-hidden="true" />
      <div className="gate-box">
        <Link to="/" className="gate-brand" style={{ color: 'var(--text)', display: 'inline-block' }} aria-label="fokolab, página inicial">foko<span>lab</span></Link>
        <p className="gate-lead">O estúdio inteiro em um só lugar.</p>
        <form className="stack" onSubmit={login}>
          <input className="input" type="email" autoComplete="email" placeholder="E-mail" aria-label="E-mail" value={f.email} onChange={set('email')} required />
          <input className="input" type="password" autoComplete="current-password" placeholder="Senha" aria-label="Senha" value={f.password} onChange={set('password')} required />
          <div className="error" role="alert">{err}</div>
          {info && <div className="small accent">{info}</div>}
          <button className="btn primary lg block" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
          <button type="button" className="btn plain" onClick={forgot}>Esqueci a senha</button>
          <p className="small muted" style={{ textAlign: 'center', marginTop: 12 }}>Ainda não tem conta? <Link className="btn plain" to="/cadastro">Criar conta</Link></p>
        </form>
      </div>
    </div>
  )
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
function Signup() {
  const [sp] = useSearchParams()
  const segment = segmentBySlug(sp.get('segmento'))?.slug ?? (sp.get('segmento') === 'tudo' ? 'tudo' : null)
  const [period, setPeriod] = useState<Period>(parsePeriod(sp.get('periodo')))
  const [extras, setExtras] = useState(clampExtras(sp.get('extras')))
  const [f, setF] = useState({ studio: '', name: '', email: '', password: '' })
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { document.title = 'Criar conta — fokolab'; captureCampaign(); track('signup_started', { periodo: period, segmento: segment }) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const errors = useMemo(() => ({
    studio: f.studio.trim().length < 2 ? 'Digite o nome da empresa ou do estúdio.' : '',
    name: f.name.trim().length < 2 ? 'Digite seu nome.' : '',
    email: !EMAIL_RE.test(f.email.trim()) ? 'Digite um e-mail válido, como voce@empresa.com.' : '',
    password: f.password.length < 8 ? 'Use pelo menos 8 caracteres.' : '',
  }), [f])
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const blur = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }))
  const show_ = (k: keyof typeof errors) => (touched[k] || (k !== 'password' && f[k].length > 3)) && errors[k]
  const per = period === 'anual' ? '/ano' : '/mês'

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    setTouched({ studio: true, name: true, email: true, password: true })
    if (Object.values(errors).some(Boolean)) return
    setBusy(true)
    try {
      // O servidor valida e recalcula tudo: nenhum valor monetário é enviado daqui.
      await teamAuth('signup', { email: f.email, password: f.password, full_name: f.name, studio_name: f.studio, plan: PLAN.id, period, extras, segment, campaign: campaign() })
      track('signup_completed', { periodo: period, extras, segmento: segment })
      const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password })
      if (error) throw new Error('Conta criada. Entre com seu e-mail e senha.')
    } catch (x) {
      const m = (x as Error).message
      setErr(/already|registered|existe|cadastrad/i.test(m) ? 'Já existe uma conta com este e-mail. Entre ou use outro e-mail.' : m || 'Não foi possível criar a conta agora. Tente de novo.')
      setBusy(false)
    }
  }

  const summary = (
    <div className="su-sum">
      <p className="su-k">{TRIAL_DAYS} dias grátis, depois</p>
      <h2 className="su-plan">{PLAN.name} · tudo incluído</h2>
      <div className="su-period" role="radiogroup" aria-label="Período de cobrança">
        {(['mensal', 'anual'] as Period[]).map((x) => (
          <button type="button" role="radio" key={x} aria-checked={period === x} onClick={() => { setPeriod(x); track('plan_selected', { periodo: x, origem: 'cadastro' }) }}>{x === 'mensal' ? 'Mensal' : 'Anual'}</button>
        ))}
      </div>
      <p className="su-price">{reais(period === 'anual' ? PLAN.annualCents : PLAN.monthlyCents)}<small>{per}</small></p>
      {period === 'anual' && <p className="su-fine" style={{ marginTop: -12, marginBottom: 16, color: '#a1a1a6' }}>Equivale a {reais(ANNUAL_PER_MONTH)}/mês. Economia de {reais(ANNUAL_SAVING)} no ano.</p>}
      <ul>{PLAN.includes.map((i) => <li key={i}>{i}</li>)}</ul>
      <div className="su-extras">
        <span>Acessos de equipe<small>{reais(SEAT.priceCents)}/mês cada · até {SEAT.max}</small></span>
        <button type="button" aria-label="Remover um acesso" onClick={() => setExtras(clampExtras(extras - 1))} disabled={!extras}>−</button>
        <output aria-live="polite">{extras}</output>
        <button type="button" aria-label="Adicionar um acesso" onClick={() => { setExtras(clampExtras(extras + 1)); track('extra_user_added', { origem: 'cadastro' }) }} disabled={extras >= SEAT.max}>+</button>
      </div>
      <div className="su-total"><span>Total {period === 'anual' ? 'anual' : 'mensal'}</span><b>{reais(periodTotal(period, extras))}</b></div>
      <p className="su-fine">Nada é cobrado agora. No fim do teste você escolhe o plano e paga pelo Asaas (cartão, Pix ou boleto). O acesso do dono está incluído.</p>
    </div>
  )

  return (
    <div className="lp su">
      <div className="su-glow" aria-hidden="true" />
      <div className="su-grid">
        <main className="su-form">
          <Link to="/" className="lp-logo su-logo" aria-label="fokolab, página inicial">foko<b>lab</b>.</Link>
          <details className="su-mob">
            <summary>{PLAN.name} {period} · <b>{reais(periodTotal(period, extras))}{per}</b></summary>
            {summary}
          </details>
          <h1 className="h2">Vamos colocar seu negócio em foco.</h1>
          <p className="lead" style={{ marginTop: 12 }}>Experimente tudo por {TRIAL_DAYS} dias grátis, sem cartão. Leva um minuto.</p>
          <form onSubmit={submit} noValidate className="su-fields">
            <label className={show_('studio') ? 'bad' : ''}>Nome da empresa ou estúdio
              <input value={f.studio} onChange={set('studio')} onBlur={blur('studio')} autoComplete="organization" aria-invalid={!!show_('studio')} aria-describedby="e-studio" required />
              <small id="e-studio">{show_('studio') || ''}</small>
            </label>
            <label className={show_('name') ? 'bad' : ''}>Seu nome
              <input value={f.name} onChange={set('name')} onBlur={blur('name')} autoComplete="name" aria-invalid={!!show_('name')} aria-describedby="e-name" required />
              <small id="e-name">{show_('name') || ''}</small>
            </label>
            <label className={show_('email') ? 'bad' : ''}>E-mail
              <input type="email" value={f.email} onChange={set('email')} onBlur={blur('email')} autoComplete="email" inputMode="email" aria-invalid={!!show_('email')} aria-describedby="e-email" required />
              <small id="e-email">{show_('email') || ''}</small>
            </label>
            <label className={show_('password') ? 'bad' : ''}>Senha
              <span className="pw">
                <input type={show ? 'text' : 'password'} value={f.password} onChange={set('password')} onBlur={blur('password')} autoComplete="new-password" aria-invalid={!!show_('password')} aria-describedby="e-pw" required minLength={8} />
                <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Ocultar' : 'Mostrar'}</button>
              </span>
              <small id="e-pw">{show_('password') || (f.password ? `${f.password.length} de 8 caracteres mínimos` : 'Mínimo de 8 caracteres.')}</small>
            </label>
            {err && <p className="su-err" role="alert">{err}</p>}
            <button className="btn btn-primary su-btn" disabled={busy}>{busy ? 'Criando sua conta…' : <>Começar meus {TRIAL_DAYS} dias grátis <span className="arrow" aria-hidden="true">↗</span></>}</button>
            <p className="su-alt">Já possui uma conta? <Link to="/login">Entrar.</Link></p>
          </form>
        </main>
        <aside className="su-side" aria-label="Resumo da contratação">{summary}</aside>
      </div>
    </div>
  )
}
