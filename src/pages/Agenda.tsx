import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CalendarDays, Trash2 } from 'lucide-react'
import { useSession } from '../lib/session'
import { notify, useEvents, useSave } from '../lib/data'
import { EVENT_TYPES, eventColor, type CalEvent } from '../lib/domain'
import { ddmm, hhmm, iso, longDate, today } from '../lib/format'
import { Empty, PageHead } from '../components/ui'

const WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export function EventRow({ e, showDate }: { e: CalEvent; showDate?: boolean }) {
  const save = useSave('calendar_events', [['events'], ['projects']])
  return (
    <div className="item">
      <span className="mono muted" style={{ width: showDate ? 84 : 44 }}>{showDate ? ddmm(e.starts_on) + ' ' : ''}{hhmm(e.start_time) || '—'}</span>
      <span className="dot" style={{ background: eventColor(e.type) }} />
      <span className="grow">
        {e.project_id ? <Link to={`/app/projetos/${e.project_id}`} style={{ color: 'var(--text)' }}>{e.title}</Link> : e.title}
        <span className="sub" style={{ display: 'block' }}>{e.type}{e.place ? ' · ' + e.place : ''}</span>
      </span>
      {!e.project_id && <button className="btn icon plain" aria-label="Apagar compromisso" onClick={() => save.mutate({ kind: 'delete', id: e.id })}><Trash2 /></button>}
    </div>
  )
}

export default function Agenda() {
  const { org } = useSession()
  const events = useEvents()
  const save = useSave('calendar_events', [['events']])
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [sel, setSel] = useState(today())
  const [f, setF] = useState({ title: '', type: EVENT_TYPES[0].name, time: '', place: '' })

  const byDay = useMemo(() => {
    const m: Record<string, CalEvent[]> = {}
    ;(events.data ?? []).forEach((e) => (m[e.starts_on] ??= []).push(e))
    return m
  }, [events.data])

  const first = new Date(ym.y, ym.m, 1)
  const start = new Date(first); start.setDate(1 - first.getDay())
  const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d })
  const td = today()
  const move = (n: number) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const pick = (k: string) => { setSel(k); const [y, m] = k.split('-').map(Number); setYm({ y, m: m - 1 }) }

  const add = async (e: FormEvent) => {
    e.preventDefault()
    await save.mutateAsync({ kind: 'insert', values: { title: f.title.trim(), type: f.type, starts_on: sel, start_time: f.time || null, place: f.place || null } })
    notify(org!.id, `Novo na agenda: ${f.title.trim()} em ${ddmm(sel)}`)
    setF({ ...f, title: '', time: '', place: '' })
  }
  const dayList = byDay[sel] ?? []

  return (
    <>
      <PageHead title="Agenda" sub="Captações, reuniões e sessões do estúdio." />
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
                <button key={k} className={`day${d.getMonth() !== ym.m ? ' out' : ''}${k === td ? ' today' : ''}${k === sel ? ' sel' : ''}`}
                  onClick={() => pick(k)} aria-label={`${d.getDate()}, ${l.length} compromissos`} aria-pressed={k === sel}>
                  <span className="dn">{d.getDate()}</span>
                  <span className="chips" style={{ display: 'contents' }}>
                    {l.slice(0, 3).map((e) => <span key={e.id} className="ev-chip" style={{ ['--c' as string]: eventColor(e.type) }}>{hhmm(e.start_time)} {e.title}</span>)}
                  </span>
                  {l.length > 3 && <span className="more">+{l.length - 3}</span>}
                </button>
              )
            })}
          </div>
          <div className="legend">{EVENT_TYPES.map((t) => <span key={t.name}><i className="dot" style={{ background: t.color, width: 8, height: 8 }} />{t.name}</span>)}</div>
        </div>

        <div>
          <h3 style={{ margin: '4px 4px 10px' }}>{longDate(sel)}</h3>
          <div className="group">
            {dayList.length ? dayList.map((e) => <EventRow key={e.id} e={e} />) : <Empty icon={<CalendarDays />} title="Dia livre" text="Marque algo abaixo." />}
          </div>
          <form className="card stack" style={{ marginTop: 16 }} onSubmit={add}>
            <h3 style={{ margin: 0 }}>Novo compromisso</h3>
            <input className="input" placeholder="O que vai acontecer" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required aria-label="Título" />
            <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} aria-label="Tipo">
              {EVENT_TYPES.map((t) => <option key={t.name}>{t.name}</option>)}
            </select>
            <div className="row">
              <input className="input" type="date" value={sel} onChange={(e) => e.target.value && pick(e.target.value)} aria-label="Data" />
              <input className="input" type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} aria-label="Horário" />
            </div>
            <input className="input" placeholder="Local (opcional)" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} aria-label="Local" />
            <button className="btn primary" disabled={save.isPending}>Salvar na agenda</button>
            <p className="small faint">Gravações de projetos são marcadas dentro de cada projeto e aparecem aqui sozinhas.</p>
          </form>
        </div>
      </div>
    </>
  )
}
