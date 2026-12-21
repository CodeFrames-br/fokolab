import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FolderKanban, Plus, Clapperboard } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/session'
import { notify, useEvents, useProjects } from '../lib/data'
import { allowedTypes, BRIEFING, PROJECT_TYPES, typeColor, eventColor, type Project, type ProjectType } from '../lib/domain'
import { ddmm, hhmm, toCents, today } from '../lib/format'
import { useQueryClient } from '@tanstack/react-query'
import { Empty, PageHead, Seg, Skeleton } from '../components/ui'

export const stepsDone = (p: Project & { _counts?: { scripts: number; timeline: number } }, shoots: number) =>
  [true, p.briefing_done, p.type === 'casamento' ? (p._counts?.timeline ?? 0) > 0 : (p._counts?.scripts ?? 0) > 0, shoots > 0]

export default function Projects() {
  const { org } = useSession()
  const projects = useProjects()
  const events = useEvents()
  const nav = useNavigate()
  const types = allowedTypes(org?.plan)
  const [filter, setFilter] = useState<'all' | ProjectType>('all')
  const list = (projects.data ?? []).filter((p) => filter === 'all' || p.type === filter)
  const td = today()

  return (
    <>
      <PageHead title="Projetos" sub="Do briefing ao dia de gravação, tudo dentro de cada projeto."
        action={<Link className="btn primary" to="/app/projetos/novo"><Plus />Novo projeto</Link>} />
      <div style={{ marginBottom: 16 }}>
        <Seg label="Filtrar por tipo" value={filter} onChange={setFilter} options={[{ id: 'all', label: 'Todos' }, ...types.map((t) => ({ id: t, label: PROJECT_TYPES[t].name }))]} />
      </div>
      {projects.isLoading ? <Skeleton h={160} n={2} /> : list.length ? (
        <div className="grid-cards">
          {list.map((p) => {
            const sh = (events.data ?? []).filter((e) => e.project_id === p.id)
            const next = sh.filter((e) => e.starts_on >= td)[0]
            const d = stepsDone(p, sh.length)
            return (
              <button key={p.id} className="card p-card" onClick={() => nav(`/app/projetos/${p.id}`)}>
                <span className="row wrap" style={{ gap: 6 }}>
                  <span className="pill"><i className="dot" style={{ background: typeColor(p.type), width: 8, height: 8 }} />{PROJECT_TYPES[p.type].name}</span>
                  <span className="pill">{p.status}</span>
                </span>
                <h3>{p.name}</h3>
                <span className="muted">{p.client_name}</span>
                <span className="progress">{d.map((x, i) => <i key={i} className={x ? 'on' : ''} />)}</span>
                <span className="small faint">{next ? `Gravação ${ddmm(next.starts_on)}${next.start_time ? ' · ' + hhmm(next.start_time) : ''}` : 'Sem gravação marcada'}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="card"><Empty icon={<FolderKanban />} title="Nenhum projeto ainda" text="Crie o primeiro e siga as etapas: briefing, roteiro e dia de gravação.">
          <Link className="btn primary" to="/app/projetos/novo" style={{ marginTop: 12 }}><Plus />Novo projeto</Link></Empty></div>
      )}
    </>
  )
}

export function NewProject() {
  const { org, isOwner, profile } = useSession()
  const nav = useNavigate()
  const qc = useQueryClient()
  const types = allowedTypes(org?.plan)
  const [type, setType] = useState<ProjectType>(types[0])
  const [f, setF] = useState({ name: '', client: '', ref: '', value: '', due: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      const { data: p, error } = await supabase.from('projects').insert({
        organization_id: org!.id, name: f.name.trim(), client_name: f.client.trim(), type,
        budget_ref: f.ref.trim() || null, due_on: f.due || null,
      }).select().single()
      if (error) throw error
      await supabase.from('briefing_items').insert(BRIEFING[type].map((q, i) => ({ organization_id: org!.id, project_id: p.id, question: q, position: i })))
      if (isOwner && f.value) await supabase.from('project_private').insert({ project_id: p.id, organization_id: org!.id, budget_value_cents: toCents(f.value) })
      notify(org!.id, `${profile?.full_name} criou o projeto ${p.name}`)
      qc.invalidateQueries({ queryKey: ['projects'] })
      nav(`/app/projetos/${p.id}?etapa=briefing`)
    } catch (x) { setErr('Não foi possível criar o projeto. ' + ((x as Error).message ?? '')); setBusy(false) }
  }

  return (
    <>
      <PageHead title="Novo projeto" sub="Comece pelo tipo: ele define o briefing, o roteiro e a cor na agenda." back={{ to: '/app/projetos', label: 'Projetos' }} />
      <form className="stack" style={{ gap: 24, maxWidth: 820 }} onSubmit={submit}>
        <div className="type-cards">
          {types.map((t) => (
            <button type="button" key={t} className="plan-card" style={{ gridTemplateColumns: 'auto 1fr' }} aria-pressed={type === t} onClick={() => setType(t)}>
              <span className="dot" style={{ background: typeColor(t), width: 12, height: 12 }} />
              <span><b style={{ fontWeight: 600 }}>{PROJECT_TYPES[t].name}</b><br /><span className="small muted">{PROJECT_TYPES[t].desc}</span></span>
            </button>
          ))}
        </div>
        <div className="card form-grid">
          <label className="field">Nome do projeto<input className="input" value={f.name} onChange={set('name')} required placeholder={type === 'casamento' ? 'Ex.: Casamento Ana e Pedro' : 'Ex.: Conteúdo de janeiro'} /></label>
          <label className="field">Cliente<input className="input" value={f.client} onChange={set('client')} required placeholder="Nome do cliente ou empresa" /></label>
          <label className="field">Orçamento
            <select className="input" defaultValue="avulso"><option value="avulso">Orçamento avulso (digitar)</option><option disabled>Do CRM (quando o CRM estiver pronto)</option></select>
          </label>
          <label className="field">Referência do orçamento<input className="input" value={f.ref} onChange={set('ref')} placeholder="Ex.: Proposta 014, pacote 4 reels" /></label>
          {isOwner && <label className="field">Valor (R$)<input className="input" inputMode="decimal" value={f.value} onChange={set('value')} placeholder="0,00" /></label>}
          <label className="field">Prazo de entrega<input className="input" type="date" value={f.due} onChange={set('due')} /></label>
        </div>
        {err && <p className="error">{err}</p>}
        <div><button className="btn primary lg" disabled={busy}>{busy ? 'Criando…' : 'Criar e ir para o briefing'}</button></div>
      </form>
    </>
  )
}

export function Shoots() {
  const events = useEvents()
  const projects = useProjects()
  const td = today()
  const all = (events.data ?? []).filter((e) => e.project_id)
  const name = (id: string | null) => projects.data?.find((p) => p.id === id)
  const row = (e: (typeof all)[number]) => {
    const p = name(e.project_id)
    return (
      <Link key={e.id} to={`/app/projetos/${e.project_id}?etapa=gravacao`} className="item link" style={{ color: 'var(--text)' }}>
        <span className="mono muted" style={{ width: 84 }}>{ddmm(e.starts_on)} {hhmm(e.start_time)}</span>
        <span className="dot" style={{ background: eventColor(e.type) }} />
        <span className="grow">{p?.name ?? e.title}<span className="sub" style={{ display: 'block' }}>{p?.client_name}{e.place ? ' · ' + e.place : ''}</span></span>
      </Link>
    )
  }
  const next = all.filter((e) => e.starts_on >= td), past = all.filter((e) => e.starts_on < td).reverse()
  return (
    <>
      <PageHead title="Gravações" sub="Todos os dias de gravação, de todos os projetos." />
      <div className="group-title">Próximas</div>
      <div className="group">{events.isLoading ? <div style={{ padding: 16 }}><Skeleton /></div> : next.length ? next.map(row) : <Empty icon={<Clapperboard />} title="Nenhuma gravação marcada" text="Marque o dia dentro de cada projeto, na etapa 4." />}</div>
      {past.length > 0 && <><div className="group-title">Já gravadas</div><div className="group">{past.map(row)}</div></>}
    </>
  )
}
