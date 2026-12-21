import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, ListChecks } from 'lucide-react'
import { useSession } from '../lib/session'
import { useEvents, useSave, useTasks } from '../lib/data'
import { eventColor } from '../lib/domain'
import { firstName, hhmm, longDate, today } from '../lib/format'
import { Empty, Skeleton } from '../components/ui'
import { TaskRow } from './Tasks'

export default function Today() {
  const { profile, org, session } = useSession()
  const uid = session!.user.id
  const tasks = useTasks()
  const events = useEvents()
  const save = useSave('tasks', [['tasks']])
  const [title, setTitle] = useState('')
  const td = today()
  const h = new Date().getHours()
  const hello = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'

  const mine = (tasks.data ?? []).filter((t) => !t.done && (t.assignee_id === uid || !t.assignee_id) && (!t.due_on || t.due_on <= td))
  const late = (tasks.data ?? []).filter((t) => !t.done && t.due_on && t.due_on < td).length
  const todayEv = (events.data ?? []).filter((e) => e.starts_on === td)
  const week = (events.data ?? []).filter((e) => e.starts_on > td && e.starts_on <= addWeek(td)).length

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    save.mutate({ kind: 'insert', values: { title: title.trim(), due_on: td, assignee_id: uid } })
    setTitle('')
  }

  return (
    <>
      <section className="hero">
        <h1>{hello}, <span className="accent">{firstName(profile?.full_name)}</span></h1>
        <p>{longDate(td)} · {org?.name}</p>
      </section>

      <div className="stats">
        <div className="card stat"><div className="n">{mine.length}</div><div className="l">Tarefas para hoje</div></div>
        <div className="card stat"><div className="n">{todayEv.length}</div><div className="l">Compromissos hoje</div></div>
        <div className="card stat"><div className="n">{week}</div><div className="l">Nos próximos 7 dias</div></div>
        <div className="card stat"><div className="n" style={{ color: late ? 'var(--bad)' : undefined }}>{late}</div><div className="l">Tarefas atrasadas</div></div>
      </div>

      <div className="cols">
        <section>
          <div className="row" style={{ margin: '0 4px 8px' }}><h2 className="grow">Minhas tarefas</h2><Link to="/app/tarefas" className="small">Ver todas</Link></div>
          <div className="group">
            {tasks.isLoading ? <div style={{ padding: 16 }}><Skeleton /></div> :
              mine.length ? mine.map((t) => <TaskRow key={t.id} t={t} />) :
              <Empty icon={<ListChecks />} title="Nada pendente para hoje" text="Adicione uma tarefa abaixo." />}
            <form className="item" onSubmit={add}>
              <input className="input" placeholder="Nova tarefa para hoje" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Nova tarefa" />
              <button className="btn primary" disabled={!title.trim()}>Adicionar</button>
            </form>
          </div>
        </section>

        <section>
          <div className="row" style={{ margin: '0 4px 8px' }}><h2 className="grow">Hoje na agenda</h2><Link to="/app/agenda" className="small">Abrir agenda</Link></div>
          <div className="group">
            {events.isLoading ? <div style={{ padding: 16 }}><Skeleton /></div> :
              todayEv.length ? todayEv.map((e) => (
                <Link to={e.project_id ? `/app/projetos/${e.project_id}` : '/app/agenda'} className="item link" key={e.id} style={{ color: 'var(--text)' }}>
                  <span className="mono muted" style={{ width: 44 }}>{hhmm(e.start_time) || '—'}</span>
                  <span className="dot" style={{ background: eventColor(e.type) }} />
                  <span className="grow"><span style={{ display: 'block' }}>{e.title}</span><span className="sub">{e.type}{e.place ? ' · ' + e.place : ''}</span></span>
                </Link>
              )) : <Empty icon={<CalendarDays />} title="Agenda livre hoje" text="Marque captações e reuniões na Agenda." />}
          </div>
        </section>
      </div>
    </>
  )
}
function addWeek(s: string) { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + 7); return d.toISOString().slice(0, 10) }
