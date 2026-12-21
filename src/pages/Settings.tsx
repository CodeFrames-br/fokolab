import { useState, type FormEvent } from 'react'
import { Moon, Sun, MonitorSmartphone } from 'lucide-react'
import { supabase, teamAuth } from '../lib/supabase'
import { useSession } from '../lib/session'
import { PLANS, type Plan } from '../lib/domain'
import { applyTheme, savedTheme, type Theme } from '../lib/theme'
import { brl, initial } from '../lib/format'
import { useToast } from '../lib/toast'
import { PageHead } from '../components/ui'

export default function Settings() {
  const { org, profile, isOwner, members, session, refresh } = useSession()
  const toast = useToast()
  const [theme, setTheme] = useState<Theme>(savedTheme())
  const [name, setName] = useState(profile?.full_name ?? '')
  const [studio, setStudio] = useState(org?.name ?? '')
  const [nm, setNm] = useState({ full_name: '', username: '', pin: '' })
  const [pin, setPin] = useState({ current: '', next: '' })
  const [pwd, setPwd] = useState('')
  const [ask, setAsk] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const isStaffLogin = session?.user.email?.endsWith('@equipe.fokolab.com.br')
  const staff = members.filter((m) => m.role === 'employee')

  const go = async (fn: () => Promise<unknown>, ok: string) => {
    setErr('')
    try { await fn(); toast(ok); refresh() } catch (e) { setErr((e as Error).message); toast((e as Error).message) }
  }
  const pickTheme = (t: Theme) => {
    setTheme(t); applyTheme(t)
    supabase.from('profiles').update({ theme: t }).eq('id', profile!.id).then(() => {})
  }
  const themes: { id: Theme; label: string; icon: typeof Moon; hint: string }[] = [
    { id: 'noite', label: 'Noite', icon: Moon, hint: 'Preto com brilho azul' },
    { id: 'claro', label: 'Claro', icon: Sun, hint: 'Fundo branco' },
    { id: 'auto', label: 'Automático', icon: MonitorSmartphone, hint: 'Segue o aparelho' },
  ]

  return (
    <>
      <PageHead title="Configurações" sub={isOwner ? 'Aparência, estúdio, plano e equipe.' : 'Aparência e seu acesso.'} />
      {err && <p className="error" role="alert" style={{ marginBottom: 12 }}>{err}</p>}

      <div className="group-title">Aparência</div>
      <div className="type-cards">
        {themes.map((t) => (
          <button key={t.id} className="plan-card" style={{ gridTemplateColumns: 'auto 1fr' }} aria-pressed={theme === t.id} onClick={() => pickTheme(t.id)}>
            <t.icon style={{ width: 22, height: 22, color: 'var(--accent-ink)' }} />
            <span><b style={{ fontWeight: 600 }}>{t.label}</b><br /><span className="small muted">{t.hint}</span></span>
          </button>
        ))}
      </div>

      <div className="group-title">Seu perfil</div>
      <form className="group" onSubmit={(e) => { e.preventDefault(); go(async () => { const r = await supabase.from('profiles').update({ full_name: name.trim() }).eq('id', profile!.id); if (r.error) throw r.error }, 'Nome atualizado.') }}>
        <div className="item"><span className="avatar lg">{initial(profile?.full_name)}</span>
          <input className="input grow" value={name} onChange={(e) => setName(e.target.value)} aria-label="Seu nome" required />
          <button className="btn">Salvar</button></div>
      </form>

      {isStaffLogin ? (<>
        <div className="group-title">Trocar PIN</div>
        <form className="group" onSubmit={(e) => { e.preventDefault(); go(() => teamAuth('change_pin', { current_pin: pin.current, pin: pin.next }), 'PIN alterado.').then(() => setPin({ current: '', next: '' })) }}>
          <div className="item"><input className="input" type="password" inputMode="numeric" maxLength={4} placeholder="PIN atual" value={pin.current} onChange={(e) => setPin({ ...pin, current: e.target.value })} required aria-label="PIN atual" />
            <input className="input" type="password" inputMode="numeric" maxLength={4} placeholder="Novo PIN" value={pin.next} onChange={(e) => setPin({ ...pin, next: e.target.value })} required aria-label="Novo PIN" />
            <button className="btn">Trocar</button></div>
        </form>
      </>) : (<>
        <div className="group-title">Trocar senha</div>
        <form className="group" onSubmit={(e) => { e.preventDefault(); go(async () => { if (pwd.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.'); const r = await supabase.auth.updateUser({ password: pwd }); if (r.error) throw new Error('Não foi possível trocar a senha.') }, 'Senha alterada.').then(() => setPwd('')) }}>
          <div className="item"><input className="input grow" type="password" autoComplete="new-password" placeholder="Nova senha (mínimo 8)" value={pwd} onChange={(e) => setPwd(e.target.value)} required aria-label="Nova senha" /><button className="btn">Trocar</button></div>
        </form>
      </>)}

      {isOwner && org && (<>
        <div className="group-title">Estúdio</div>
        <form className="group" onSubmit={(e) => { e.preventDefault(); go(async () => { const r = await supabase.from('organizations').update({ name: studio.trim() }).eq('id', org.id); if (r.error) throw r.error }, 'Estúdio atualizado.') }}>
          <div className="item"><input className="input grow" value={studio} onChange={(e) => setStudio(e.target.value)} aria-label="Nome do estúdio" required minLength={2} /><button className="btn">Salvar</button></div>
        </form>

        <div className="group-title">Plano</div>
        <div className="stack">
          {PLANS.map((p) => (
            <button key={p.id} className="plan-card" aria-pressed={org.plan === p.id}
              onClick={() => go(async () => { const r = await supabase.from('organizations').update({ plan: p.id as Plan }).eq('id', org.id); if (r.error) throw r.error }, `Plano ${p.name} ativado.`)}>
              <span className="dot" style={{ background: org.plan === p.id ? 'var(--accent)' : 'var(--fill)' }} />
              <span><b style={{ fontWeight: 600 }}>{p.name}</b><br /><span className="small muted">{p.desc}</span></span>
              <span className="price">{brl(org.plan_prices?.[p.id])}<span className="small muted">/mês</span></span>
            </button>
          ))}
          <p className="small muted">O plano define quais tipos de projeto aparecem: Conteúdo (Empresarial e Outros), Casamento (Casamento e Outros) ou Completo (todos).</p>
        </div>

        <div className="group-title">Equipe · {staff.length} de {org.max_staff} acessos extras</div>
        <div className="group">
          {members.filter((m) => m.role === 'admin').map((m) => (
            <div className="item" key={m.user_id}><span className="avatar">{initial(m.profile?.full_name)}</span><span className="grow">{m.profile?.full_name}<span className="sub" style={{ display: 'block' }}>Dono</span></span></div>
          ))}
          {staff.map((m) => (
            <div key={m.user_id}>
              <div className="item">
                <span className="avatar">{initial(m.profile?.full_name)}</span>
                <span className="grow">{m.profile?.full_name}<span className="sub" style={{ display: 'block' }}>@{m.profile?.username} · {m.status === 'active' ? 'Ativo' : 'Desativado'} · {brl(org.seat_price_cents)}/mês</span></span>
                <button className="btn" onClick={() => setAsk(ask === m.user_id ? null : m.user_id)}>Gerenciar</button>
              </div>
              {ask === m.user_id && <ManageMember id={m.user_id} active={m.status === 'active'} go={go} done={() => setAsk(null)} />}
            </div>
          ))}
        </div>
        {staff.length < org.max_staff ? (
          <form className="card form-grid" style={{ marginTop: 12 }} onSubmit={(e: FormEvent) => { e.preventDefault(); go(() => teamAuth('create_member', nm), `Acesso de ${nm.full_name} criado.`).then(() => setNm({ full_name: '', username: '', pin: '' })) }}>
            <h3 className="full" style={{ margin: 0 }}>Novo acesso da equipe</h3>
            <label className="field">Nome<input className="input" value={nm.full_name} onChange={(e) => setNm({ ...nm, full_name: e.target.value })} required /></label>
            <label className="field">Usuário<input className="input" autoCapitalize="none" value={nm.username} onChange={(e) => setNm({ ...nm, username: e.target.value.toLowerCase().replace(/\s/g, '') })} placeholder="ex.: daniel" required /></label>
            <label className="field">PIN (4 números)<input className="input" type="password" inputMode="numeric" maxLength={4} value={nm.pin} onChange={(e) => setNm({ ...nm, pin: e.target.value })} required autoComplete="new-password" /></label>
            <div className="full row wrap"><button className="btn primary">Criar acesso</button><span className="small muted">Cada acesso extra custa {brl(org.seat_price_cents)}/mês. A equipe não vê Orçamentos, valores nem Financeiro.</span></div>
          </form>
        ) : <p className="small muted" style={{ margin: '10px 4px' }}>Limite de acessos extras atingido.</p>}
      </>)}
      <div style={{ height: 24 }} />
    </>
  )
}

function ManageMember({ id, active, go, done }: { id: string; active: boolean; go: (fn: () => Promise<unknown>, ok: string) => Promise<void>; done: () => void }) {
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="item wrap" style={{ background: 'var(--fill-2)' }}>
      <input className="input" style={{ maxWidth: 160 }} type="password" inputMode="numeric" maxLength={4} placeholder="Novo PIN" value={pin} onChange={(e) => setPin(e.target.value)} aria-label="Novo PIN" autoComplete="new-password" />
      <button className="btn" onClick={() => go(() => teamAuth('reset_pin', { user_id: id, pin }), 'PIN redefinido.').then(done)}>Redefinir PIN</button>
      <button className="btn" onClick={() => go(() => teamAuth('set_status', { user_id: id, status: active ? 'disabled' : 'active' }), active ? 'Acesso desativado.' : 'Acesso reativado.').then(done)}>{active ? 'Desativar' : 'Reativar'}</button>
      {!confirm ? <button className="btn danger" onClick={() => setConfirm(true)}>Remover</button> :
        <><span className="small">Remover de vez este acesso?</span><button className="btn danger" onClick={() => go(() => teamAuth('remove_member', { user_id: id }), 'Acesso removido.').then(done)}>Sim, remover</button></>}
    </div>
  )
}
