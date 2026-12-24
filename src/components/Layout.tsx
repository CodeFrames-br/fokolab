import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { hasAccess, trialDaysLeft } from '../lib/domain'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Sun, CalendarDays, Bell, Target, FileText, Users, FileSignature, FolderKanban, Clapperboard,
  Scissors, CircleCheck, Send, Archive, ListChecks, Wallet, MessageCircle, Settings, Ellipsis, LogOut,
  type LucideIcon, CalendarRange, BarChart3 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/session'
import { initial } from '../lib/format'
import { Sheet } from './ui'

type Item = { to: string; label: string; icon: LucideIcon; owner?: boolean }
export const MENU: { group: string; items: Item[] }[] = [
  { group: 'Início', items: [
    { to: '/app/hoje', label: 'Meu dia', icon: Sun },
    { to: '/app/agenda', label: 'Agenda', icon: CalendarDays },
    { to: '/app/notificacoes', label: 'Notificações', icon: Bell },
  ] },
  { group: 'Comercial', items: [
    { to: '/app/crm', label: 'CRM', icon: Target },
    { to: '/app/orcamentos', label: 'Orçamentos', icon: FileText, owner: true },
    { to: '/app/clientes', label: 'Clientes', icon: Users },
    { to: '/app/contratos', label: 'Contratos', icon: FileSignature },
  ] },
  { group: 'Produção', items: [
    { to: '/app/projetos', label: 'Projetos', icon: FolderKanban },
    { to: '/app/gravacoes', label: 'Gravações', icon: Clapperboard },
    { to: '/app/calendario', label: 'Calendário de conteúdo', icon: CalendarRange },
  ] },
  { group: 'Flow', items: [
    { to: '/app/fila', label: 'Fila de edição', icon: Scissors },
    { to: '/app/aprovacao', label: 'Aprovação', icon: CircleCheck },
    { to: '/app/entregas', label: 'Entregas', icon: Send },
    { to: '/app/arquivos', label: 'Arquivos', icon: Archive },
    { to: '/app/tarefas', label: 'Tarefas', icon: ListChecks },
  ] },
  { group: 'Financeiro', items: [{ to: '/app/financeiro', label: 'Financeiro', icon: Wallet, owner: true }, { to: '/app/relatorios', label: 'Relatórios', icon: BarChart3, owner: true }] },
  { group: 'Mensagens', items: [{ to: '/app/mensagens', label: 'Fala com a equipe', icon: MessageCircle }] },
]

function useBadges() {
  const { org, session } = useSession()
  const qc = useQueryClient()
  const uid = session?.user.id
  const q = useQuery({
    queryKey: ['badges', org?.id, uid],
    enabled: !!org && !!uid,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data: r } = await supabase.from('message_reads').select('last_read_at').eq('organization_id', org!.id).eq('user_id', uid!).maybeSingle()
      const since = r?.last_read_at ?? '1970-01-01'
      const { count: msgs } = await supabase.from('messages').select('id', { count: 'exact', head: true })
        .eq('organization_id', org!.id).neq('author_id', uid!).gt('created_at', since)
      const { count: notifs } = await supabase.from('notifications').select('id', { count: 'exact', head: true })
        .eq('user_id', uid!).is('read_at', null)
      return { msgs: msgs ?? 0, notifs: notifs ?? 0 }
    },
  })
  useEffect(() => {
    if (!org) return
    const ch = supabase.channel('badges-' + org.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `organization_id=eq.${org.id}` }, () => {
        qc.invalidateQueries({ queryKey: ['badges'] }); qc.invalidateQueries({ queryKey: ['messages'] })
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` }, () => {
        qc.invalidateQueries({ queryKey: ['badges'] }); qc.invalidateQueries({ queryKey: ['notifications'] })
      })
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [org, uid, qc])
  return q.data ?? { msgs: 0, notifs: 0 }
}

export default function Layout() {
  const { org, profile, isOwner } = useSession()
  const badges = useBadges()
  const [more, setMore] = useState(false)
  const loc = useLocation()
  useEffect(() => { setMore(false); window.scrollTo(0, 0) }, [loc.pathname])
  const count = (to: string) => (to === '/app/mensagens' ? badges.msgs : to === '/app/notificacoes' ? badges.notifs : 0)
  const groups = MENU.map((g) => ({ ...g, items: g.items.filter((i) => !i.owner || isOwner) })).filter((g) => g.items.length)
  const isAt = (p: string) => loc.pathname === p || loc.pathname.startsWith(p + '/')

  const link = (i: Item) => (
    <NavLink key={i.to} to={i.to} className={({ isActive }) => 'nav-link' + (isActive || isAt(i.to) ? ' active' : '')}>
      <i.icon />{i.label}
      {count(i.to) > 0 && <span className="count on">{count(i.to)}</span>}
    </NavLink>
  )

  return (
    <div className="app">
      <div className="glow" aria-hidden="true" />
      <aside className="side" aria-label="Menu principal">
        <div className="brand">foko<span>lab</span></div>
        <div className="studio-chip"><b>{org?.name}</b><span className="small muted">fokolab · tudo incluído</span></div>
        <nav>
          {groups.map((g) => (
            <div className="nav-group" key={g.group}><h4>{g.group}</h4>{g.items.map(link)}</div>
          ))}
          <div className="nav-group"><h4>Estúdio</h4>{link({ to: '/app/ajustes', label: 'Configurações', icon: Settings })}</div>
        </nav>
        <div className="me">
          <span className="avatar">{initial(profile?.full_name)}</span>
          <div className="grow small"><b style={{ fontWeight: 600 }}>{profile?.full_name}</b><br /><span className="muted">{isOwner ? 'Dono' : 'Equipe'}</span></div>
          <button className="btn icon plain" aria-label="Sair" onClick={() => supabase.auth.signOut()}><LogOut /></button>
        </div>
      </aside>

      <div>
        <header className="topbar"><div className="brand">foko<span>lab</span></div><span className="avatar">{initial(profile?.full_name)}</span></header>
        <main className="main">
          <TrialBar />
          {hasAccess(org) || loc.pathname.startsWith('/app/assinatura') || loc.pathname.startsWith('/app/ajustes') ? <Outlet /> : <Paywall />}
        </main>
      </div>

      <nav className="tabbar" aria-label="Atalhos">
        {[{ to: '/app/hoje', label: 'Hoje', icon: Sun }, { to: '/app/agenda', label: 'Agenda', icon: CalendarDays }, { to: '/app/projetos', label: 'Projetos', icon: FolderKanban }, { to: '/app/mensagens', label: 'Mensagens', icon: MessageCircle }].map((t) => (
          <NavLink key={t.to} to={t.to} className={isAt(t.to) ? 'active' : ''}>
            <t.icon />{t.label}{count(t.to) > 0 && <span className="badge">{count(t.to)}</span>}
          </NavLink>
        ))}
        <button onClick={() => setMore(true)} aria-label="Mais opções"><Ellipsis />Mais{badges.notifs > 0 && <span className="badge">{badges.notifs}</span>}</button>
      </nav>

      <Sheet open={more} onClose={() => setMore(false)} label="Menu">
        {groups.map((g) => (
          <div key={g.group}>
            <div className="group-title">{g.group}</div>
            <div className="group">{g.items.map((i) => (
              <NavLink key={i.to} to={i.to} className="item link" style={{ color: 'var(--text)' }}>
                <i.icon style={{ width: 20, height: 20, color: 'var(--accent-ink)' }} /><span className="grow">{i.label}</span>
                {count(i.to) > 0 && <span className="pill accent">{count(i.to)}</span>}
              </NavLink>
            ))}</div>
          </div>
        ))}
        <div className="group-title">Estúdio</div>
        <div className="group">
          <NavLink to="/app/ajustes" className="item link" style={{ color: 'var(--text)' }}><Settings style={{ width: 20, height: 20, color: 'var(--accent-ink)' }} /><span className="grow">Configurações</span></NavLink>
          <button className="item link" style={{ width: '100%', border: 0, background: 'none', color: 'var(--bad)' }} onClick={() => supabase.auth.signOut()}><LogOut style={{ width: 20, height: 20 }} /><span>Sair</span></button>
        </div>
      </Sheet>
    </div>
  )
}

function TrialBar() {
  const { org, isOwner } = useSession()
  const days = trialDaysLeft(org)
  if (days === null || !hasAccess(org)) return null
  return (
    <div className="trial-bar" role="status">
      <span>{days <= 1 ? 'Último dia do seu teste grátis.' : `Teste grátis: faltam ${days} dias.`} Tudo está liberado até lá.</span>
      {isOwner ? <Link className="btn primary sm" to="/app/assinatura">Assinar agora</Link> : <span className="small muted">Fale com o responsável pelo estúdio para continuar depois do teste.</span>}
    </div>
  )
}

function Paywall() {
  const { org, isOwner } = useSession()
  const ended = org?.access_status === 'trial'
  return (
    <div className="paywall">
      <h1>{ended ? 'Seu teste grátis terminou.' : 'Seu acesso está pausado.'}</h1>
      <p className="muted">{ended ? 'Esperamos que o fokolab tenha ajudado. Assine para continuar de onde parou: tudo o que você cadastrou continua guardado.' : 'Não identificamos o pagamento da assinatura. Regularize para voltar a usar: seus dados continuam guardados.'}</p>
      {isOwner ? <Link className="btn primary lg" to="/app/assinatura">Escolher meu plano</Link> : <p>Peça ao responsável pelo estúdio para assinar o fokolab.</p>}
    </div>
  )
}
