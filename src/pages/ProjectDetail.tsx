import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2, Plus, FileText, Clock, Clapperboard } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { memberName, useSession } from '../lib/session'
import { notify } from '../lib/data'
import { allowedTypes, FORMATS, PROJECT_TYPES, SCRIPT_STATUSES, STATUSES, WEDDING_TIMELINE, type CalEvent, type Project } from '../lib/domain'
import { brl, ddmm, hhmm, toCents, today } from '../lib/format'
import { useToast } from '../lib/toast'
import { Empty, PageHead, Skeleton } from '../components/ui'

type Tab = 'dados' | 'briefing' | 'roteiro' | 'gravacao'
type Brief = { id: string; question: string; answer: string; position: number }
type Script = { id: string; title: string; format: string; body: string; status: string }
type TL = { id: string; at_time: string; title: string; place: string | null }

export default function ProjectDetail() {
  const { id } = useParams()
  const [sp, setSp] = useSearchParams()
  const tab = (sp.get('etapa') as Tab) || 'dados'
  const { org, isOwner } = useSession()
  const qc = useQueryClient()
  const q = useQuery({
    queryKey: ['project', id], enabled: !!id,
    queryFn: async () => {
      const [p, priv, b, s, t, e] = await Promise.all([
        supabase.from('projects').select('*').eq('id', id!).single(),
        isOwner ? supabase.from('project_private').select('*').eq('project_id', id!).maybeSingle() : Promise.resolve({ data: null }),
        supabase.from('briefing_items').select('*').eq('project_id', id!).order('position'),
        supabase.from('scripts').select('*').eq('project_id', id!).order('position').order('created_at'),
        supabase.from('timeline_items').select('*').eq('project_id', id!).order('at_time'),
        supabase.from('calendar_events').select('*').eq('project_id', id!).order('starts_on'),
      ])
      if (p.error) throw p.error
      return { p: p.data as Project, value: (priv.data as { budget_value_cents: number } | null)?.budget_value_cents ?? null,
        brief: (b.data ?? []) as Brief[], scripts: (s.data ?? []) as Script[], tl: (t.data ?? []) as TL[], shoots: (e.data ?? []) as CalEvent[] }
    },
  })
  const reload = () => { qc.invalidateQueries({ queryKey: ['project', id] }); qc.invalidateQueries({ queryKey: ['projects'] }); qc.invalidateQueries({ queryKey: ['events'] }) }

  if (q.isLoading) return <Skeleton h={80} n={4} />
  if (!q.data) return <Empty title="Projeto não encontrado" />
  const { p } = q.data
  const wed = p.type === 'casamento'
  const done = [true, p.briefing_done, wed ? q.data.tl.length > 0 : q.data.scripts.length > 0, q.data.shoots.length > 0]
  const steps: [Tab, string][] = [['dados', 'Projeto e orçamento'], ['briefing', wed ? 'Questionário' : 'Briefing'], ['roteiro', wed ? 'Cronograma do dia' : 'Roteiro'], ['gravacao', 'Dia de gravação']]

  return (
    <>
      <PageHead title={p.name} sub={`${p.client_name} · ${PROJECT_TYPES[p.type].name}${p.due_on ? ' · entrega ' + ddmm(p.due_on) : ''}`}
        back={{ to: '/app/projetos', label: 'Projetos' }} action={<span className="pill" style={{ fontSize: 13, padding: '6px 12px' }}>{p.status}</span>} />
      <div className="steps" role="tablist">
        {steps.map(([k, l], i) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`step${tab === k ? ' current' : ''}${done[i] ? ' done' : ''}`} onClick={() => setSp({ etapa: k }, { replace: true })}>
            <small>{done[i] ? '✓ ' : ''}Etapa {i + 1}</small><b>{l}</b>
          </button>
        ))}
      </div>
      {tab === 'dados' && <Dados p={p} value={q.data.value} reload={reload} orgPlan={org?.plan} />}
      {tab === 'briefing' && <Briefing p={p} items={q.data.brief} reload={reload} />}
      {tab === 'roteiro' && (wed ? <Timeline p={p} items={q.data.tl} reload={reload} /> : <Scripts p={p} items={q.data.scripts} reload={reload} />)}
      {tab === 'gravacao' && <Shoots p={p} items={q.data.shoots} reload={reload} />}
    </>
  )
}

function Dados({ p, value, reload, orgPlan }: { p: Project; value: number | null; reload: () => void; orgPlan?: 'conteudo' | 'casamento' | 'completo' }) {
  const { isOwner, org } = useSession()
  const toast = useToast()
  const nav = useNavigate()
  const [f, setF] = useState({ name: p.name, client: p.client_name, type: p.type, status: p.status, ref: p.budget_ref ?? '', value: value != null ? String(value / 100).replace('.', ',') : '', due: p.due_on ?? '', notes: p.notes ?? '' })
  const [del, setDel] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const types = Array.from(new Set([...allowedTypes(orgPlan), p.type]))
  const save = async (e: FormEvent) => {
    e.preventDefault()
    const r = await supabase.from('projects').update({ name: f.name.trim(), client_name: f.client.trim(), type: f.type, status: f.status, budget_ref: f.ref || null, due_on: f.due || null, notes: f.notes || null }).eq('id', p.id)
    if (r.error) { toast('Não foi possível salvar.'); return }
    if (isOwner) await supabase.from('project_private').upsert({ project_id: p.id, organization_id: org!.id, budget_value_cents: f.value ? toCents(f.value) : null })
    if (f.name !== p.name || f.client !== p.client_name) await supabase.from('calendar_events').update({ title: `${f.name.trim()} · ${f.client.trim()}` }).eq('project_id', p.id)
    toast('Projeto salvo.'); reload()
  }
  const remove = async () => { await supabase.from('projects').delete().eq('id', p.id); reload(); nav('/app/projetos') }
  return (
    <form className="card form-grid" onSubmit={save}>
      <label className="field">Nome do projeto<input className="input" value={f.name} onChange={set('name')} required /></label>
      <label className="field">Cliente<input className="input" value={f.client} onChange={set('client')} required /></label>
      <label className="field">Tipo<select className="input" value={f.type} onChange={set('type')}>{types.map((t) => <option key={t} value={t}>{PROJECT_TYPES[t].name}</option>)}</select></label>
      <label className="field">Status<select className="input" value={f.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="field">Referência do orçamento<input className="input" value={f.ref} onChange={set('ref')} /></label>
      {isOwner && <label className="field">Valor (R$){value != null && <span className="faint"> · atual {brl(value)}</span>}<input className="input" inputMode="decimal" value={f.value} onChange={set('value')} placeholder="0,00" /></label>}
      <label className="field">Prazo de entrega<input className="input" type="date" value={f.due} onChange={set('due')} /></label>
      <label className="field full">Observações<textarea className="input" value={f.notes} onChange={set('notes')} /></label>
      <div className="full row wrap">
        <button className="btn primary">Salvar</button>
        {isOwner && !del && <button type="button" className="btn danger" onClick={() => setDel(true)}>Excluir projeto</button>}
        {del && <><span className="small">Excluir o projeto e as gravações dele da agenda?</span><button type="button" className="btn danger" onClick={remove}>Sim, excluir</button><button type="button" className="btn" onClick={() => setDel(false)}>Cancelar</button></>}
      </div>
    </form>
  )
}

function Briefing({ p, items, reload }: { p: Project; items: Brief[]; reload: () => void }) {
  const { org } = useSession()
  const toast = useToast()
  const [ans, setAns] = useState<Record<string, string>>({})
  const [doneB, setDoneB] = useState(p.briefing_done)
  const [newQ, setNewQ] = useState('')
  useEffect(() => { setAns(Object.fromEntries(items.map((i) => [i.id, i.answer]))) }, [items])
  const saveAll = async (e?: FormEvent) => {
    e?.preventDefault()
    const changed = items.filter((i) => (ans[i.id] ?? '') !== i.answer)
    await Promise.all(changed.map((i) => supabase.from('briefing_items').update({ answer: ans[i.id] }).eq('id', i.id)))
    if (doneB !== p.briefing_done) await supabase.from('projects').update({ briefing_done: doneB }).eq('id', p.id)
    toast('Briefing salvo.'); reload()
  }
  const addQ = async (e: FormEvent) => {
    e.preventDefault(); if (!newQ.trim()) return
    await saveAll()
    await supabase.from('briefing_items').insert({ organization_id: org!.id, project_id: p.id, question: newQ.trim(), position: items.length })
    setNewQ(''); reload()
  }
  const delQ = async (id: string) => { await supabase.from('briefing_items').delete().eq('id', id); reload() }
  return (
    <>
      <form className="card stack" onSubmit={saveAll}>
        <h3 style={{ margin: 0 }}>{p.type === 'casamento' ? 'Questionário dos noivos' : 'Briefing'}</h3>
        {items.length ? items.map((i) => (
          <div key={i.id} className="field" style={{ color: 'var(--text)' }}>
            <span className="row"><label htmlFor={'b' + i.id} className="grow" style={{ fontWeight: 600, fontSize: 15 }}>{i.question}</label>
              <button type="button" className="btn icon plain" aria-label="Remover pergunta" onClick={() => delQ(i.id)}><Trash2 /></button></span>
            <textarea id={'b' + i.id} className="input" rows={2} style={{ minHeight: 64 }} value={ans[i.id] ?? ''} onChange={(e) => setAns({ ...ans, [i.id]: e.target.value })} />
          </div>
        )) : <Empty icon={<FileText />} title="Sem perguntas" text="Adicione abaixo." />}
        <div className="row wrap">
          <label className="check grow"><input type="checkbox" checked={doneB} onChange={(e) => setDoneB(e.target.checked)} />Briefing completo</label>
          <button className="btn primary">Salvar respostas</button>
        </div>
      </form>
      <form className="card row" style={{ marginTop: 16 }} onSubmit={addQ}>
        <input className="input grow" placeholder="Nova pergunta para este projeto" value={newQ} onChange={(e) => setNewQ(e.target.value)} aria-label="Nova pergunta" />
        <button className="btn"><Plus />Adicionar</button>
      </form>
      <p className="small faint" style={{ margin: '12px 4px' }}>Link para o cliente responder sozinho: entra numa próxima etapa.</p>
    </>
  )
}

function Scripts({ p, items, reload }: { p: Project; items: Script[]; reload: () => void }) {
  const { org } = useSession()
  const toast = useToast()
  const [n, setN] = useState({ title: '', format: FORMATS[0], body: '' })
  const [open, setOpen] = useState<string | null>(null)
  const [edit, setEdit] = useState<Record<string, { title: string; body: string }>>({})
  const add = async (e: FormEvent) => {
    e.preventDefault()
    await supabase.from('scripts').insert({ organization_id: org!.id, project_id: p.id, title: n.title.trim(), format: n.format, body: n.body, position: items.length })
    setN({ title: '', format: FORMATS[0], body: '' }); reload()
  }
  const upd = async (id: string, v: Record<string, unknown>, msg?: string) => { await supabase.from('scripts').update(v).eq('id', id); if (msg) toast(msg); reload() }
  return (
    <>
      <div className="group">
        {items.length ? items.map((s) => {
          const ed = edit[s.id] ?? { title: s.title, body: s.body }
          return (
            <div key={s.id}>
              <div className="item link" onClick={() => setOpen(open === s.id ? null : s.id)}>
                <FileText style={{ width: 18, height: 18, color: 'var(--accent-ink)' }} />
                <span className="grow">{s.title}<span className="sub" style={{ display: 'block' }}>{s.format}</span></span>
                <select className="input" style={{ width: 'auto', minHeight: 34, padding: '4px 32px 4px 12px', fontSize: 13 }} value={s.status} aria-label="Status do roteiro"
                  onClick={(e) => e.stopPropagation()} onChange={(e) => upd(s.id, { status: e.target.value })}>
                  {SCRIPT_STATUSES.map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
              {open === s.id && (
                <form className="item stack" style={{ display: 'grid', background: 'var(--fill-2)' }} onSubmit={(e) => { e.preventDefault(); upd(s.id, { title: ed.title, body: ed.body }, 'Roteiro salvo.') }}>
                  <input className="input" value={ed.title} onChange={(e) => setEdit({ ...edit, [s.id]: { ...ed, title: e.target.value } })} aria-label="Título" />
                  <textarea className="input" rows={8} value={ed.body} onChange={(e) => setEdit({ ...edit, [s.id]: { ...ed, body: e.target.value } })} aria-label="Texto do roteiro" />
                  <div className="row"><button className="btn primary">Salvar roteiro</button><button type="button" className="btn danger" onClick={async () => { await supabase.from('scripts').delete().eq('id', s.id); reload() }}>Excluir</button></div>
                </form>
              )}
            </div>
          )
        }) : <Empty icon={<FileText />} title="Nenhum roteiro ainda" text="Um roteiro por vídeo. Escreva abaixo." />}
      </div>
      <form className="card stack" style={{ marginTop: 16 }} onSubmit={add}>
        <h3 style={{ margin: 0 }}>Novo roteiro</h3>
        <div className="row wrap"><input className="input grow" placeholder="Título do vídeo" value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} required aria-label="Título do vídeo" />
          <select className="input" style={{ width: 'auto' }} value={n.format} onChange={(e) => setN({ ...n, format: e.target.value })} aria-label="Formato">{FORMATS.map((x) => <option key={x}>{x}</option>)}</select></div>
        <textarea className="input" rows={5} placeholder="Gancho, falas, cenas e chamada final" value={n.body} onChange={(e) => setN({ ...n, body: e.target.value })} aria-label="Texto" />
        <div><button className="btn primary">Adicionar roteiro</button></div>
      </form>
    </>
  )
}

function Timeline({ p, items, reload }: { p: Project; items: TL[]; reload: () => void }) {
  const { org } = useSession()
  const [n, setN] = useState({ time: '', title: '', place: '' })
  const add = async (e: FormEvent) => {
    e.preventDefault()
    await supabase.from('timeline_items').insert({ organization_id: org!.id, project_id: p.id, at_time: n.time, title: n.title.trim(), place: n.place || null })
    setN({ time: '', title: '', place: '' }); reload()
  }
  const template = async () => {
    await supabase.from('timeline_items').insert(WEDDING_TIMELINE.map(([t, title, place]) => ({ organization_id: org!.id, project_id: p.id, at_time: t, title, place: place || null })))
    reload()
  }
  return (
    <>
      <div className="group">
        {items.length ? items.map((t) => (
          <div className="item" key={t.id}>
            <span className="mono" style={{ width: 52 }}>{hhmm(t.at_time)}</span>
            <span className="grow">{t.title}{t.place && <span className="sub" style={{ display: 'block' }}>{t.place}</span>}</span>
            <button className="btn icon plain" aria-label="Remover" onClick={async () => { await supabase.from('timeline_items').delete().eq('id', t.id); reload() }}><Trash2 /></button>
          </div>
        )) : <Empty icon={<Clock />} title="Cronograma vazio" text="Comece pelo modelo de casamento e ajuste os horários.">
          <button className="btn primary" style={{ marginTop: 12 }} onClick={template}>Usar modelo de casamento</button></Empty>}
      </div>
      <form className="card row wrap" style={{ marginTop: 16 }} onSubmit={add}>
        <input className="input" type="time" style={{ width: 130 }} value={n.time} onChange={(e) => setN({ ...n, time: e.target.value })} required aria-label="Horário" />
        <input className="input grow" placeholder="Momento" value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} required aria-label="Momento" />
        <input className="input grow" placeholder="Local (opcional)" value={n.place} onChange={(e) => setN({ ...n, place: e.target.value })} aria-label="Local" />
        <button className="btn primary">Adicionar</button>
      </form>
    </>
  )
}

function Shoots({ p, items, reload }: { p: Project; items: CalEvent[]; reload: () => void }) {
  const { org, members, session, profile } = useSession()
  const toast = useToast()
  const types = p.type === 'outros' ? ['Outro', 'Fotografia em estúdio'] : [PROJECT_TYPES[p.type].eventType, 'Fotografia em estúdio']
  const [f, setF] = useState({ date: today(), start: '', end: '', type: types[0], place: '', notes: '', team: [session!.user.id] })
  const add = async (e: FormEvent) => {
    e.preventDefault()
    const r = await supabase.from('calendar_events').insert({ organization_id: org!.id, project_id: p.id, title: `${p.name} · ${p.client_name}`, type: f.type,
      starts_on: f.date, start_time: f.start || null, end_time: f.end || null, place: f.place || null, notes: f.notes || null, team: f.team })
    if (r.error) { toast('Não foi possível salvar.'); return }
    if (p.status === 'Planejamento') await supabase.from('projects').update({ status: 'Pré-produção' }).eq('id', p.id)
    notify(org!.id, `${profile?.full_name} marcou gravação: ${p.name} em ${ddmm(f.date)}`)
    toast('Gravação marcada e colocada na agenda.')
    setF({ ...f, start: '', end: '', place: '', notes: '' }); reload()
  }
  const toggle = (id: string) => setF({ ...f, team: f.team.includes(id) ? f.team.filter((x) => x !== id) : [...f.team, id] })
  return (
    <>
      <div className="group">
        {items.length ? items.map((s) => (
          <div className="item" key={s.id}>
            <span className="mono" style={{ width: 92 }}>{ddmm(s.starts_on)} {hhmm(s.start_time)}{s.end_time ? '–' + hhmm(s.end_time) : ''}</span>
            <span className="grow">{s.place || 'Local a definir'}<span className="sub" style={{ display: 'block' }}>{s.team.map((t) => memberName(members, t)).filter(Boolean).join(', ') || 'Equipe a definir'}{s.notes ? ' · ' + s.notes : ''}</span></span>
            <span className="pill">{s.type}</span>
            <button className="btn icon plain" aria-label="Remover dia" onClick={async () => { await supabase.from('calendar_events').delete().eq('id', s.id); reload() }}><Trash2 /></button>
          </div>
        )) : <Empty icon={<Clapperboard />} title="Nenhum dia marcado" text="Cada dia salvo aqui entra sozinho na Agenda." />}
      </div>
      <form className="card form-grid" style={{ marginTop: 16 }} onSubmit={add}>
        <h3 className="full" style={{ margin: 0 }}>Marcar dia de gravação</h3>
        <label className="field">Data<input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required /></label>
        <label className="field">Início<input className="input" type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></label>
        <label className="field">Fim<input className="input" type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></label>
        <label className="field">Tipo na agenda<select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{types.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="field full">Local<input className="input" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} placeholder="Endereço ou nome do local" /></label>
        <div className="field full">Equipe<div className="row wrap">{members.filter((m) => m.status === 'active').map((m) => (
          <label key={m.user_id} className="pill" style={{ cursor: 'pointer', padding: '8px 14px', fontSize: 14, color: 'var(--text)', background: f.team.includes(m.user_id) ? 'color-mix(in srgb, var(--accent) 22%, transparent)' : undefined }}>
            <input type="checkbox" checked={f.team.includes(m.user_id)} onChange={() => toggle(m.user_id)} style={{ accentColor: 'var(--accent)' }} />{m.profile?.full_name}
          </label>))}</div></div>
        <label className="field full">Observações<textarea className="input" rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Equipamentos, figurino, contato no local" /></label>
        <div className="full"><button className="btn primary">Salvar e colocar na agenda</button></div>
      </form>
    </>
  )
}
