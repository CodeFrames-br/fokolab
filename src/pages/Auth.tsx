import { useState, type FormEvent } from 'react'
import { supabase, teamAuth } from '../lib/supabase'
import { PLANS, type Plan } from '../lib/domain'
import { brl } from '../lib/format'
import { Seg } from '../components/ui'

const PRICES: Record<Plan, number> = { conteudo: 14900, casamento: 14900, completo: 17900 }

export default function Auth() {
  const [mode, setMode] = useState<'entrar' | 'criar'>('entrar')
  const [who, setWho] = useState<'dono' | 'equipe'>('dono')
  const [step, setStep] = useState(1)
  const [plan, setPlan] = useState<Plan>('completo')
  const [f, setF] = useState({ email: '', password: '', username: '', pin: '', name: '', studio: '' })
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  async function run(fn: () => Promise<void>) {
    setErr(''); setInfo(''); setBusy(true)
    try { await fn() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  const login = (e: FormEvent) => { e.preventDefault(); run(async () => {
    if (who === 'dono') {
      const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password })
      if (error) throw new Error('E-mail ou senha incorretos.')
    } else {
      const s = await teamAuth<{ access_token: string; refresh_token: string }>('login', { username: f.username, pin: f.pin })
      const { error } = await supabase.auth.setSession(s)
      if (error) throw new Error('Não foi possível entrar. Tente de novo.')
    }
  }) }

  const signup = (e: FormEvent) => { e.preventDefault()
    if (step === 1) { if (f.password.length < 8) { setErr('A senha precisa ter pelo menos 8 caracteres.'); return } setErr(''); setStep(2); return }
    run(async () => {
      await teamAuth('signup', { email: f.email, password: f.password, full_name: f.name, studio_name: f.studio, plan })
      const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password })
      if (error) throw new Error('Conta criada. Entre com seu e-mail e senha.')
    })
  }

  const forgot = () => run(async () => {
    if (!f.email.trim()) throw new Error('Digite seu e-mail acima primeiro.')
    const { error } = await supabase.auth.resetPasswordForEmail(f.email.trim(), { redirectTo: location.origin + '/ajustes' })
    if (error) throw new Error('Não foi possível enviar agora. Tente em alguns minutos.')
    setInfo('Enviamos um link para criar uma nova senha.')
  })

  return (
    <div className="gate">
      <div className="glow" aria-hidden="true" />
      <div className="gate-box">
        <div className="gate-brand">foko<span>lab</span></div>
        <p className="gate-lead">{mode === 'entrar' ? 'O estúdio inteiro em um só lugar.' : step === 1 ? 'Crie o seu estúdio. Leva um minuto.' : 'Qual plano combina com o seu trabalho?'}</p>

        {mode === 'entrar' ? (
          <form className="stack" onSubmit={login}>
            <Seg label="Tipo de acesso" value={who} onChange={(v) => { setWho(v); setErr('') }} options={[{ id: 'dono', label: 'Dono do estúdio' }, { id: 'equipe', label: 'Equipe' }]} />
            {who === 'dono' ? (<>
              <input className="input" type="email" autoComplete="email" placeholder="E-mail" value={f.email} onChange={set('email')} required />
              <input className="input" type="password" autoComplete="current-password" placeholder="Senha" value={f.password} onChange={set('password')} required />
            </>) : (<>
              <input className="input" autoCapitalize="none" autoComplete="username" placeholder="Usuário" value={f.username} onChange={set('username')} required />
              <input className="input" type="password" inputMode="numeric" maxLength={4} autoComplete="current-password" placeholder="PIN de 4 números" value={f.pin} onChange={set('pin')} required />
            </>)}
            <div className="error" role="alert">{err}</div>
            {info && <div className="small accent">{info}</div>}
            <button className="btn primary lg block" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
            {who === 'dono' && <button type="button" className="btn plain" onClick={forgot}>Esqueci a senha</button>}
            <p className="small muted" style={{ textAlign: 'center', marginTop: 12 }}>Ainda não tem conta? <button type="button" className="btn plain" onClick={() => { setMode('criar'); setStep(1); setErr('') }}>Criar estúdio</button></p>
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
                {PLANS.map((p) => (
                  <button type="button" key={p.id} className="plan-card" aria-pressed={plan === p.id} onClick={() => setPlan(p.id)}>
                    <span className="dot" style={{ background: plan === p.id ? 'var(--accent)' : 'var(--fill)' }} />
                    <span><b style={{ fontWeight: 600 }}>{p.name}</b><br /><span className="small muted">{p.desc}</span></span>
                    <span className="price">{brl(PRICES[p.id])}<span className="small muted">/mês</span></span>
                  </button>
                ))}
                <p className="small muted">7 dias grátis para testar. Você pode trocar de plano quando quiser.</p>
              </div>
            )}
            <div className="error" role="alert">{err}</div>
            <button className="btn primary lg block" disabled={busy}>{step === 1 ? 'Continuar' : busy ? 'Criando…' : 'Criar meu estúdio'}</button>
            {step === 2 && <button type="button" className="btn plain" onClick={() => setStep(1)}>Voltar</button>}
            <p className="small muted" style={{ textAlign: 'center', marginTop: 12 }}>Já tem conta? <button type="button" className="btn plain" onClick={() => { setMode('entrar'); setErr('') }}>Entrar</button></p>
          </form>
        )}
      </div>
    </div>
  )
}
