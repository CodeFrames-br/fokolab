import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { planBySlug, PLANS as OFFER } from '../config/commercial'
import { track } from '../lib/track'
import { supabase, teamAuth } from '../lib/supabase'
import type { Plan } from '../lib/domain'
import { brl } from '../lib/format'

export default function Auth({ mode }: { mode: 'entrar' | 'criar' }) {
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const [step, setStep] = useState(1)
  const [plan, setPlan] = useState<Plan>(planBySlug(sp.get('plano'))?.id ?? 'completo')
  useEffect(() => { if (mode === 'criar') track('cadastro_inicio', { plano: sp.get('plano') }) }, [mode, sp])
  const [f, setF] = useState({ email: '', password: '', name: '', studio: '' })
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

  const signup = (e: FormEvent) => { e.preventDefault()
    if (step === 1) { if (f.password.length < 8) { setErr('A senha precisa ter pelo menos 8 caracteres.'); return } setErr(''); setStep(2); return }
    run(async () => {
      await teamAuth('signup', { email: f.email, password: f.password, full_name: f.name, studio_name: f.studio, plan })
      track('cadastro_concluido', { plano: plan })
      const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password })
      if (error) throw new Error('Conta criada. Entre com seu e-mail e senha.')
    })
  }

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
        <p className="gate-lead">{mode === 'entrar' ? 'O estúdio inteiro em um só lugar.' : step === 1 ? 'Crie o seu estúdio. Leva um minuto.' : 'Qual plano combina com o seu trabalho?'}</p>

        {mode === 'entrar' ? (
          <form className="stack" onSubmit={login}>
            <input className="input" type="email" autoComplete="email" placeholder="E-mail" value={f.email} onChange={set('email')} required />
            <input className="input" type="password" autoComplete="current-password" placeholder="Senha" value={f.password} onChange={set('password')} required />
            <div className="error" role="alert">{err}</div>
            {info && <div className="small accent">{info}</div>}
            <button className="btn primary lg block" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
            <button type="button" className="btn plain" onClick={forgot}>Esqueci a senha</button>
            <p className="small muted" style={{ textAlign: 'center', marginTop: 12 }}>Ainda não tem conta? <Link className="btn plain" to="/cadastro">Criar conta</Link></p>
          </form>
        ) : (
          <form className="stack" onSubmit={signup}>
            {step === 1 ? (<>
              <input className="input" placeholder="Nome do estúdio" value={f.studio} onChange={set('studio')} required minLength={2} />
              <input className="input" placeholder="Seu nome" autoComplete="name" value={f.name} onChange={set('name')} required minLength={2} />
              <input className="input" type="email" autoComplete="email" placeholder="E-mail" value={f.email} onChange={set('email')} required />
              <input className="input" type="password" autoComplete="new-password" placeholder="Senha (mínimo 8 caracteres)" value={f.password} onChange={set('password')} required minLength={8} />
            </>) : (
              <div className="stack">
                {OFFER.map((p) => (
                  <button type="button" key={p.id} className="plan-card" aria-pressed={plan === p.id} onClick={() => setPlan(p.id)}>
                    <span className="dot" style={{ background: plan === p.id ? 'var(--accent)' : 'var(--fill)' }} />
                    <span><b style={{ fontWeight: 600 }}>{p.name}</b><br /><span className="small muted">{p.audience}</span></span>
                    <span className="price">{p.monthlyCents != null ? <>{brl(p.monthlyCents)}<span className="small muted">/mês</span></> : 'Consultar'}</span>
                  </button>
                ))}
                <p className="small muted">Você pode trocar de plano depois, em Configurações.</p>
              </div>
            )}
            <div className="error" role="alert">{err}</div>
            <button className="btn primary lg block" disabled={busy}>{step === 1 ? 'Continuar' : busy ? 'Criando…' : 'Criar meu estúdio'}</button>
            {step === 2 && <button type="button" className="btn plain" onClick={() => setStep(1)}>Voltar</button>}
            <p className="small muted" style={{ textAlign: 'center', marginTop: 12 }}>Já tem conta? <Link className="btn plain" to="/login">Entrar</Link></p>
          </form>
        )}
      </div>
    </div>
  )
}
