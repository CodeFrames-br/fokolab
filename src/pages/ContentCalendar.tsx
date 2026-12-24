import { useMemo, useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, Plus, Copy, ExternalLink, CalendarRange } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { memberName, useSession } from '../lib/session'
import { notify, useProjects, useTable } from '../lib/data'
import { ddmm, hhmm, iso, longDate, today } from '../lib/format'
import { useToast } from '../lib/toast'
import { Empty, PageHead, Seg, Sheet, Skeleton } from '../components/ui'
import type { Client } from './Clients'

export type Post = { id: string; client_id: string | null; project_id: string | null; title: string; publish_on: string; publish_time: string | null; channel: string; format: string; status: Status; caption: string | null; notes: string | null; link: string | null; assignee_id: string | null }
type Status = 'Ideia' | 'Roteiro' | 'Produção' | 'Aprovação' | 'Agendado' | 'Publicado'
export const POST_STATUS: { name: Status; color: string }[] = [
  { name: 'Ideia', color: '#8e8e93' },
  { name: 'Roteiro', color: '#af52de' },
  { name: 'Produção', color: '#ff9f0a' },
  { name: 'Aprovação', color: '#ffcc00' },
  { name: 'Agendado', color: 'var(--accent)' },
  { name: 'Publicado', color: '#30d158' },
]
const CHANNELS = ['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Facebook', 'Site/Blog', 'Outro']
const FORMATS = ['Reels', 'Carrossel', 'Post', 'Stories', 'Vídeo', 'Short', 'Outro']
const WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const statusColor = (s: string) => POST_STATUS.find((x) => x.name === s)?.color ?? '#8e8e93'

export default function ContentCalendar() {
  const posts = useTable<Post>('content_posts', [{ col: 'publish_on' }, { col: 'publish_time' }])
  const clients = useTable<Client>('clients', [{ col: 'name' }])
  const qc = useQueryClient()
  const toast = useToast()
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [sel, setSel] = useState(today())
  const [client, setClient] = useState('')
  const [view, setView] = useState<'mes' | 'lista'>('mes')
  const [open, setOpen] = useState<Post | { publish_on: string } | null>(null)
  const [drag, setDrag] = useState<string | null>(null)

  const filtered = (posts.data ?? []).filter((p) => !client || p.client_id === client)
  const byDay = useMemo(() => {
    const m: Record<string, Post[]> = {}
    filtered.forEach((p) => (m[p.publish_on] ??= []).push(p))
    return m
  }, [filtered])
  const first = new Date(ym.y, ym.m, 1)
  const start = new Date(first); start.setDate(1 - first.getDay())
  const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d })
  const monthKey = iso(first).slice(0, 7)
  const monthPosts = filtered.filter((p) => p.publish_on.slice(0, 7) === monthKey)
  const td = today()
  const move = (n: number) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const pick = (k: string) => { setSel(k); const [y, m] = k.split('-').map(Number); setYm({ y, m: m - 1 }) }
  const reschedule = async (id: string, day: string) => {
    const { error } = await supabase.from('content_posts').update({ publish_on: day }).eq('id', id)
    if (error) toast('Não foi possível mover.'); else { qc.invalidateQueries({ queryKey: ['content_posts'] }); toast(`Movido para ${ddmm(day)}.`) }
  }
  const setStatus = async (p: Post, status: string) => {
    await supabase.from('content_posts').update({ status }).eq('id', p.id)
    qc.invalidateQueries({ queryKey: ['content_posts'] })
  }
  const clientName = (id: string | null) => clients.data?.find((c) => c.id === id)?.name
  const count = (s: Status) => monthPosts.filter((p) => p.status === s).length

  return (
    <>
      <PageHead title="Calendário de conteúdo" sub="O que vai ser publicado, para quem e quando." action={<button className="btn primary" onClick={() => setOpen({ publish_on: sel })}><Plus />Novo conteúdo</button>} />
      <div className="row wrap" style={{ marginBottom: 16, gap: 12 }}>
        <Seg label="Visualização" value={view} onChange={setView} options={[{ id: 'mes', label: 'Mês' }, { id: 'lista', label: 'Lista' }]} />
        <select className="input" style={{ maxWidth: 260 }} value={client} onChange={(e) => setClient(e.target.value)} aria-label="Filtrar por cliente">
          <option value="">Todos os clientes</option>{(clients.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="stats">
        <div className="card stat"><div className="n">{monthPosts.length}</div><div className="l">Conteúdos no mês</div></div>
        <div className="card stat"><div className="n">{count('Aprovação')}</div><div className="l">Aguardando aprovação</div></div>
        <div className="card stat"><div className="n">{count('Agendado')}</div><div className="l">Agendados</div></div>
        <div className="card stat"><div className="n">{count('Publicado')}</div><div className="l">Publicados</div></div>
      </div>

      {posts.isLoading ? <Skeleton h={300} n={1} /> : view === 'mes' ? (
        <div className="cal-wrap">
          <div className="card">
            <div className="cal-head">
              <h2>{first.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h2>
              <button className="btn icon" aria-label="Mês anterior" onClick={() => move(-1)}><ChevronLeft /></button>
              <button className="btn" onClick={() => pick(td)}>Hoje</button>
              <button className="btn icon" aria-label="Próximo mês" onClick={() => move(1)}><ChevronRight /></button>
            </div>
            <div className="cal">
              {WD.map((w) => <span className="wd" key={w}>{w}</span>)}
              {cells.map((d) => {
                const k = iso(d), l = byDay[k] ?? []
                return (
                  <button key={k} className={`day${d.getMonth() !== ym.m ? ' out' : ''}${k === td ? ' today' : ''}${k === sel ? ' sel' : ''}${drag ? ' drop' : ''}`}
                    onClick={() => pick(k)} onDoubleClick={() => setOpen({ publish_on: k })}
                    onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag) reschedule(drag, k); setDrag(null) }}
                    aria-label={`${d.getDate()}, ${l.length} conteúdos`} aria-pressed={k === sel}>
                    <span className="dn">{d.getDate()}</span>
                    <span className="chips" style={{ display: 'contents' }}>
                      {l.slice(0, 3).map((p) => (
                        <span key={p.id} className="ev-chip" draggable onDragStart={(e) => { e.stopPropagation(); setDrag(p.id) }} onDragEnd={() => setDrag(null)}
                          style={{ ['--c' as string]: statusColor(p.status) }} title={`${p.title} · ${p.status}`}>{p.format} · {p.title}</span>
                      ))}
                    </span>
                    {l.length > 3 && <span className="more">+{l.length - 3}</span>}
                  </button>
                )
              })}
            </div>
            <div className="legend">{POST_STATUS.map((s) => <span key={s.name}><i className="dot" style={{ background: s.color, width: 8, height: 8 }} />{s.name}</span>)}</div>
            <p className="small faint" style={{ marginTop: 8 }}>No computador, arraste um conteúdo para outro dia para reagendar. Clique duas vezes num dia para criar.</p>
          </div>
          <div>
            <h3 style={{ margin: '4px 4px 10px' }}>{longDate(sel)}</h3>
            <div className="group">
              {(byDay[sel] ?? []).length ? (byDay[sel] ?? []).map((p) => <PostRow key={p.id} p={p} client={clientName(p.client_id)} onOpen={() => setOpen(p)} onStatus={(s) => setStatus(p, s)} />)
                : <Empty icon={<CalendarRange />} title="Nada para este dia" text="Crie um conteúdo para este dia." />}
            </div>
            <button className="btn" style={{ marginTop: 12 }} onClick={() => setOpen({ publish_on: sel })}><Plus />Conteúdo em {ddmm(sel)}</button>
          </div>
        </div>
      ) : (
        <>
          <div className="cal-head" style={{ maxWidth: 520 }}>
            <h2>{first.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h2>
            <button className="btn icon" aria-label="Mês anterior" onClick={() => move(-1)}><ChevronLeft /></button>
            <button className="btn icon" aria-label="Próximo mês" onClick={() => move(1)}><ChevronRight /></button>
          </div>
          <div className="group">
            {monthPosts.length ? monthPosts.map((p) => <PostRow key={p.id} p={p} showDate client={clientName(p.client_id)} onOpen={() => setOpen(p)} onStatus={(s) => setStatus(p, s)} />)
              : <Empty icon={<CalendarRange />} title="Nenhum conteúdo neste mês" text="Planeje o mês do seu cliente aqui." />}
          </div>
        </>
      )}

      <Sheet open={!!open} onClose={() => setOpen(null)} label="Conteúdo">
        {open && <PostForm p={'id' in open ? open : null} date={open.publish_on} defaultClient={client} onDone={() => setOpen(null)} />}
      </Sheet>
    </>
  )
}

function PostRow({ p, client, showDate, onOpen, onStatus }: { p: Post; client?: string; showDate?: boolean; onOpen: () => void; onStatus: (s: string) => void }) {
  return (
    <div className="item link" onClick={onOpen}>
      <span className="dot" style={{ background: statusColor(p.status) }} />
      <span className="grow">{p.title}
        <span className="sub" style={{ display: 'block' }}>{[showDate ? ddmm(p.publish_on) + (p.publish_time ? ' ' + hhmm(p.publish_time) : '') : hhmm(p.publish_time), client, `${p.format} · ${p.channel}`].filter(Boolean).join(' · ')}</span>
      </span>
      <select className="input" style={{ width: 'auto', padding: '6px 10px', fontSize: 13 }} value={p.status} onClick={(e) => e.stopPropagation()} onChange={(e) => onStatus(e.target.value)} aria-label={`Status de ${p.title}`}>
        {POST_STATUS.map((s) => <option key={s.name}>{s.name}</option>)}
      </select>
    </div>
  )
}

function PostForm({ p, date, defaultClient, onDone }: { p: Post | null; date: string; defaultClient: string; onDone: () => void }) {
  const { org, members, profile } = useSession()
  const clients = useTable<Client>('clients', [{ col: 'name' }])
  const projects = useProjects()
  const qc = useQueryClient()
  const toast = useToast()
  const [f, setF] = useState({ title: p?.title ?? '', client_id: p?.client_id ?? defaultClient, project_id: p?.project_id ?? '', publish_on: p?.publish_on ?? date, publish_time: p?.publish_time?.slice(0, 5) ?? '', channel: p?.channel ?? 'Instagram', format: p?.format ?? 'Reels', status: p?.status ?? 'Ideia', caption: p?.caption ?? '', notes: p?.notes ?? '', link: p?.link ?? '', assignee_id: p?.assignee_id ?? '' })
  const [del, setDel] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const values = () => ({ ...f, title: f.title.trim(), client_id: f.client_id || null, project_id: f.project_id || null, publish_time: f.publish_time || null, caption: f.caption || null, notes: f.notes || null, link: f.link || null, assignee_id: f.assignee_id || null })
  const refresh = () => qc.invalidateQueries({ queryKey: ['content_posts'] })
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (f.link && !/^https?:\/\//i.test(f.link)) { toast('O link precisa começar com https://'); return }
    const v = values()
    const r = p ? await supabase.from('content_posts').update(v).eq('id', p.id) : await supabase.from('content_posts').insert({ ...v, organization_id: org!.id })
    if (r.error) { toast('Não foi possível salvar.'); return }
    if (v.assignee_id && v.assignee_id !== p?.assignee_id && v.assignee_id !== profile?.id) notify(org!.id, `${profile?.full_name} colocou "${v.title}" no seu calendário de conteúdo (${ddmm(v.publish_on)})`, v.assignee_id)
    refresh(); toast('Conteúdo salvo.'); onDone()
  }
  const duplicate = async () => {
    const { error } = await supabase.from('content_posts').insert({ ...values(), title: f.title.trim() + ' (cópia)', status: 'Ideia', link: null, organization_id: org!.id })
    if (error) toast('Não foi possível duplicar.'); else { refresh(); toast('Conteúdo duplicado.'); onDone() }
  }
  const remove = async () => { await supabase.from('content_posts').delete().eq('id', p!.id); refresh(); toast('Conteúdo excluído.'); onDone() }
  return (
    <form className="stack" onSubmit={save}>
      <h2>{p ? p.title : 'Novo conteúdo'}</h2>
      <div className="form-grid">
        <label className="field full">Tema ou título<input className="input" value={f.title} onChange={set('title')} placeholder="Ex.: Bastidores da coleção de verão" required /></label>
        <label className="field">Cliente<select className="input" value={f.client_id} onChange={set('client_id')}><option value="">Sem cliente</option>{(clients.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="field">Projeto<select className="input" value={f.project_id} onChange={set('project_id')}><option value="">Sem projeto</option>{(projects.data ?? []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label className="field">Data de publicação<input className="input" type="date" value={f.publish_on} onChange={set('publish_on')} required /></label>
        <label className="field">Horário<input className="input" type="time" value={f.publish_time} onChange={set('publish_time')} /></label>
        <label className="field">Canal<select className="input" value={f.channel} onChange={set('channel')}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="field">Formato<select className="input" value={f.format} onChange={set('format')}>{FORMATS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="field">Status<select className="input" value={f.status} onChange={set('status')}>{POST_STATUS.map((s) => <option key={s.name}>{s.name}</option>)}</select></label>
        <label className="field">Responsável<select className="input" value={f.assignee_id} onChange={set('assignee_id')}><option value="">Ninguém</option>{members.filter((m) => m.status === 'active').map((m) => <option key={m.user_id} value={m.user_id}>{m.profile?.full_name}</option>)}</select></label>
        <label className="field full">Legenda<textarea className="input" rows={5} value={f.caption} onChange={set('caption')} placeholder="Texto que vai com a publicação" /></label>
        <label className="field full">Observações<textarea className="input" value={f.notes} onChange={set('notes')} placeholder="Referências, hashtags, música, CTA…" /></label>
        <label className="field full">Link da publicação<input className="input" type="url" value={f.link} onChange={set('link')} placeholder="https://…" /></label>
      </div>
      {p?.assignee_id && <p className="small muted" style={{ margin: 0 }}>Responsável atual: {memberName(members, p.assignee_id)}</p>}
      <div className="row wrap">
        <button className="btn primary">Salvar</button>
        {p && <button type="button" className="btn" onClick={duplicate}><Copy />Duplicar</button>}
        {p?.link && <a className="btn" href={p.link} target="_blank" rel="noreferrer"><ExternalLink />Ver publicação</a>}
        {p && !del && <button type="button" className="btn danger" onClick={() => setDel(true)}>Excluir</button>}
        {del && <><span className="small">Excluir este conteúdo?</span><button type="button" className="btn danger" onClick={remove}>Sim, excluir</button></>}
      </div>
    </form>
  )
}
