import { useState, type FormEvent } from 'react'
import { ListChecks, Trash2 } from 'lucide-react'
import { memberName, useSession } from '../lib/session'
import { notify, useSave, useTasks } from '../lib/data'
import type { Task } from '../lib/domain'
import { ddmm, today } from '../lib/format'
import { Empty, PageHead, Seg, Skeleton } from '../components/ui'

export function TaskRow({ t }: { t: Task }) {
  const { members } = useSession()
  const save = useSave('tasks', [['tasks']])
  const late = !t.done && t.due_on && t.due_on < today()
  return (
    <div className="item">
      <input type="checkbox" className="check" style={{ width: 22, height: 22, accentColor: 'var(--accent)' }} checked={t.done}
        aria-label={`Concluir: ${t.title}`} onChange={(e) => save.mutate({ kind: 'update', id: t.id, values: { done: e.target.checked } })} />
      <span className="grow" style={{ textDecoration: t.done ? 'line-through' : undefined, color: t.done ? 'var(--text-3)' : undefined }}>
        {t.title}
        {(t.due_on || t.assignee_id) && <span className="sub" style={{ display: 'block', color: late ? 'var(--bad)' : undefined }}>
          {[t.due_on && (late ? 'Atrasada · ' : '') + ddmm(t.due_on), memberName(members, t.assignee_id)].filter(Boolean).join(' · ')}
        </span>}
      </span>
      <button className="btn icon plain" aria-label="Apagar tarefa" onClick={() => save.mutate({ kind: 'delete', id: t.id })}><Trash2 /></button>
    </div>
  )
}

export default function Tasks() {
  const { members, session, org, profile } = useSession()
  const uid = session!.user.id
  const tasks = useTasks()
  const save = useSave('tasks', [['tasks']])
  const [filter, setFilter] = useState<'pend' | 'mine' | 'done' | 'all'>('pend')
  const [f, setF] = useState({ title: '', due_on: '', assignee_id: '' })

  const list = (tasks.data ?? []).filter((t) =>
    filter === 'all' ? true : filter === 'done' ? t.done : filter === 'mine' ? !t.done && t.assignee_id === uid : !t.done)

  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (!f.title.trim()) return
    await save.mutateAsync({ kind: 'insert', values: { title: f.title.trim(), due_on: f.due_on || null, assignee_id: f.assignee_id || null } })
    if (f.assignee_id && f.assignee_id !== uid) notify(org!.id, `${profile?.full_name} te passou uma tarefa: ${f.title.trim()}`, f.assignee_id)
    setF({ title: '', due_on: '', assignee_id: '' })
  }

  return (
    <>
      <PageHead title="Tarefas" sub="Tudo o que precisa ser feito, por pessoa e prazo." />
      <form className="card form-grid" onSubmit={add} style={{ marginBottom: 24 }}>
        <label className="field full">Nova tarefa<input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Descreva a tarefa" required /></label>
        <label className="field">Prazo<input className="input" type="date" value={f.due_on} onChange={(e) => setF({ ...f, due_on: e.target.value })} /></label>
        <label className="field">Responsável
          <select className="input" value={f.assignee_id} onChange={(e) => setF({ ...f, assignee_id: e.target.value })}>
            <option value="">Sem responsável</option>
            {members.filter((m) => m.status === 'active').map((m) => <option key={m.user_id} value={m.user_id}>{m.profile?.full_name}</option>)}
          </select>
        </label>
        <div className="full"><button className="btn primary">Adicionar tarefa</button></div>
      </form>
      <div style={{ marginBottom: 12 }}>
        <Seg label="Filtro" value={filter} onChange={setFilter} options={[{ id: 'pend', label: 'Pendentes' }, { id: 'mine', label: 'Minhas' }, { id: 'done', label: 'Feitas' }, { id: 'all', label: 'Todas' }]} />
      </div>
      <div className="group">
        {tasks.isLoading ? <div style={{ padding: 16 }}><Skeleton /></div> :
          list.length ? list.map((t) => <TaskRow key={t.id} t={t} />) : <Empty icon={<ListChecks />} title="Nenhuma tarefa aqui" text="Crie a primeira no formulário acima." />}
      </div>
    </>
  )
}
