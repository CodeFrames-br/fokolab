import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { Plus, Clapperboard, CheckCircle2, Link2, Upload, Download, Trash2, FolderOpen, PackageCheck } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { memberName, useSession } from '../lib/session'
import { notify, useProjects, useTable } from '../lib/data'
import { ddmm, today, timeAgo } from '../lib/format'
import { useToast } from '../lib/toast'
import { Empty, PageHead, Seg, Sheet, Skeleton } from '../components/ui'
import { copy, publicUrl, PublicShell } from './Proposals'

/* ───────── Fila de edição ───────── */
type Edit = { id: string; title: string; project_id: string | null; editor_id: string | null; status: 'Na fila' | 'Editando' | 'Revisão' | 'Pronto'; priority: number; due_on: string | null; notes: string | null; created_at: string }
const E_STATUS: Edit['status'][] = ['Na fila', 'Editando', 'Revisão', 'Pronto']
const PRIO = { 1: 'Alta', 2: 'Normal', 3: 'Baixa' } as Record<number, string>

export function EditQueue() {
  const { members, profile } = useSession()
  const q = useTable<Edit>('edits', [{ col: 'priority' }, { col: 'due_on', asc: true }])
  const projects = useProjects()
  const qc = useQueryClient()
  const [who, setWho] = useState<'todos' | 'meus'>('todos')
  const [open, setOpen] = useState<Edit | 'new' | null>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const rows = (q.data ?? []).filter((e) => who === 'todos' || e.editor_id === profile?.id)
  const move = async (id: string, status: string) => { await supabase.from('edits').update({ status }).eq('id', id); qc.invalidateQueries({ queryKey: ['edits'] }) }
  const td = today()
  return (
    <>
      <PageHead title="Fila de edição" sub="Quem está editando o quê, e até quando." action={<button className="btn primary" onClick={() => setOpen('new')}><Plus />Nova edição</button>} />
      <div style={{ marginBottom: 16 }}><Seg label="Editor" value={who} onChange={setWho} options={[{ id: 'todos', label: 'Toda a equipe' }, { id: 'meus', label: 'Minhas edições' }]} /></div>
      {q.isLoading ? <Skeleton h={200} n={1} /> : (
        <div className="kanban four">
          {E_STATUS.map((s) => {
            const items = rows.filter((e) => e.status === s)
            return (
              <section key={s} className={'kcol' + (drag ? ' droppable' : '')} aria-label={s} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag) move(drag, s); setDrag(null) }}>
                <header><b>{s}</b><span className="small muted">{items.length}</span></header>
                {items.map((e) => (
                  <button key={e.id} className="kcard" draggable onDragStart={() => setDrag(e.id)} onDragEnd={() => setDrag(null)} onClick={() => setOpen(e)}>
                    <b>{e.title}</b>
                    <span className="sub">{projects.data?.find((p) => p.id === e.project_id)?.name ?? 'Sem projeto'}</span>
                    <span className="row wrap" style={{ gap: 6 }}>
                      {e.priority === 1 && <span className="pill" style={{ color: 'var(--bad)' }}>Alta</span>}
                      {e.editor_id && <span className="pill">{memberName(members, e.editor_id)}</span>}
                      {e.due_on && <span className="pill" style={{ color: e.due_on < td && s !== 'Pronto' ? 'var(--bad)' : undefined }}>{ddmm(e.due_on)}</span>}
                    </span>
                  </button>
                ))}
              </section>
            )
          })}
        </div>
      )}
      <Sheet open={!!open} onClose={() => setOpen(null)} label="Edição">
        {open && <EditForm e={open === 'new' ? null : open} onDone={() => setOpen(null)} />}
      </Sheet>
    </>
  )
}

function EditForm({ e, onDone }: { e: Edit | null; onDone: () => void }) {
  const { org, members, profile } = useSession()
  const projects = useProjects()
  const qc = useQueryClient()
  const toast = useToast()
  const [f, setF] = useState({ title: e?.title ?? '', project_id: e?.project_id ?? '', editor_id: e?.editor_id ?? '', status: e?.status ?? 'Na fila', priority: String(e?.priority ?? 2), due_on: e?.due_on ?? '', notes: e?.notes ?? '' })
  const [del, setDel] = useState(false)
  const set = (k: keyof typeof f) => (x: { target: { value: string } }) => setF({ ...f, [k]: x.target.value })
  const save = async (ev: FormEvent) => {
    ev.preventDefault()
    const v = { ...f, project_id: f.project_id || null, editor_id: f.editor_id || null, priority: Number(f.priority), due_on: f.due_on || null, notes: f.notes || null }
    const r = e ? await supabase.from('edits').update(v).eq('id', e.id) : await supabase.from('edits').insert({ ...v, organization_id: org!.id })
    if (r.error) { toast('Não foi possível salvar.'); return }
    if (v.editor_id && v.editor_id !== e?.editor_id && v.editor_id !== profile?.id) notify(org!.id, `${profile?.full_name} colocou "${v.title}" na sua fila de edição`, v.editor_id)
    qc.invalidateQueries({ queryKey: ['edits'] }); toast('Edição salva.'); onDone()
  }
  const remove = async () => { await supabase.from('edits').delete().eq('id', e!.id); qc.invalidateQueries({ queryKey: ['edits'] }); onDone() }
  return (
    <form className="stack" onSubmit={save}>
      <h2>{e ? e.title : 'Nova edição'}</h2>
      <div className="form-grid">
        <label className="field full">O que editar<input className="input" value={f.title} onChange={set('title')} placeholder="Ex.: Reels 03 · bastidores" required /></label>
        <label className="field">Projeto<select className="input" value={f.project_id} onChange={set('project_id')}><option value="">Sem projeto</option>{(projects.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="field">Editor<select className="input" value={f.editor_id} onChange={set('editor_id')}><option value="">Ninguém ainda</option>{members.filter((m) => m.status === 'active').map((m) => <option key={m.user_id} value={m.user_id}>{m.profile?.full_name}</option>)}</select></label>
        <label className="field">Status<select className="input" value={f.status} onChange={set('status')}>{E_STATUS.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="field">Prioridade<select className="input" value={f.priority} onChange={set('priority')}>{[1, 2, 3].map((p) => <option key={p} value={p}>{PRIO[p]}</option>)}</select></label>
        <label className="field">Prazo<input className="input" type="date" value={f.due_on} onChange={set('due_on')} /></label>
        <label className="field full">Orientações<textarea className="input" value={f.notes} onChange={set('notes')} placeholder="Trilha, referências, cortes, legendas…" /></label>
      </div>
      <div className="row wrap">
        <button className="btn primary">Salvar</button>
        {e && !del && <button type="button" className="btn danger" onClick={() => setDel(true)}>Excluir</button>}
        {del && <><span className="small">Excluir?</span><button type="button" className="btn danger" onClick={remove}>Sim, excluir</button></>}
      </div>
    </form>
  )
}

/* ───────── Aprovação e Entregas ───────── */
type Deliverable = { id: string; title: string; project_id: string | null; client_name: string; kind: 'video' | 'fotos' | 'outro'; url: string | null; version: number; status: 'Aguardando aprovação' | 'Ajustes pedidos' | 'Aprovado' | 'Entregue'; client_comment: string | null; responded_at: string | null; delivered_at: string | null; public_token: string; created_at: string }
const KIND = { video: 'Vídeo', fotos: 'Fotos', outro: 'Outro' }

export function Deliverables({ mode }: { mode: 'aprovacao' | 'entregas' }) {
  const q = useTable<Deliverable>('deliverables', [{ col: 'updated_at', asc: false }])
  const qc = useQueryClient()
  const toast = useToast()
  const [open, setOpen] = useState<Deliverable | 'new' | null>(null)
  const want = mode === 'aprovacao' ? ['Aguardando aprovação', 'Ajustes pedidos'] : ['Aprovado', 'Entregue']
  const rows = (q.data ?? []).filter((d) => want.includes(d.status))
  const deliver = async (d: Deliverable) => { await supabase.from('deliverables').update({ status: 'Entregue', delivered_at: new Date().toISOString() }).eq('id', d.id); qc.invalidateQueries({ queryKey: ['deliverables'] }); toast('Marcado como entregue.') }
  return (
    <>
      <PageHead title={mode === 'aprovacao' ? 'Aprovação' : 'Entregas'}
        sub={mode === 'aprovacao' ? 'Mande o link: o cliente assiste, aprova ou pede ajuste.' : 'O que já foi aprovado e o que já está com o cliente.'}
        action={mode === 'aprovacao' ? <button className="btn primary" onClick={() => setOpen('new')}><Plus />Enviar para aprovação</button> : undefined} />
      <div className="group">
        {q.isLoading ? <div style={{ padding: 16 }}><Skeleton /></div> : rows.length ? rows.map((d) => (
          <div className="item link" key={d.id} onClick={() => setOpen(d)}>
            <span className="avatar">{d.status === 'Entregue' ? <PackageCheck style={{ width: 16 }} /> : d.status === 'Aprovado' ? <CheckCircle2 style={{ width: 16 }} /> : <Clapperboard style={{ width: 16 }} />}</span>
            <span className="grow">{d.title} <span className="faint small">v{d.version}</span>
              <span className="sub" style={{ display: 'block' }}>{[d.client_name, KIND[d.kind], d.client_comment ? `“${d.client_comment.slice(0, 80)}”` : null].filter(Boolean).join(' · ')}</span></span>
            <span className={'pill' + (d.status === 'Aprovado' || d.status === 'Entregue' ? ' accent' : '')} style={d.status === 'Ajustes pedidos' ? { color: 'var(--bad)' } : undefined}>{d.status}</span>
            {mode === 'aprovacao' && <button className="btn icon plain" aria-label="Copiar link de aprovação" onClick={(e) => { e.stopPropagation(); copy(publicUrl(`/aprovar/${d.public_token}`), toast) }}><Link2 /></button>}
            {d.status === 'Aprovado' && <button className="btn small" onClick={(e) => { e.stopPropagation(); deliver(d) }}>Entregar</button>}
          </div>
        )) : <Empty icon={mode === 'aprovacao' ? <Clapperboard /> : <PackageCheck />} title={mode === 'aprovacao' ? 'Nada aguardando o cliente' : 'Nenhuma entrega ainda'} text={mode === 'aprovacao' ? 'Cole o link do vídeo ou da galeria e envie para o cliente aprovar.' : 'Quando o cliente aprovar, o material aparece aqui.'} />}
      </div>
      <Sheet open={!!open} onClose={() => setOpen(null)} label="Material">
        {open && <DeliverableForm d={open === 'new' ? null : open} onDone={() => setOpen(null)} />}
      </Sheet>
    </>
  )
}

function DeliverableForm({ d, onDone }: { d: Deliverable | null; onDone: () => void }) {
  const { org } = useSession()
  const projects = useProjects()
  const qc = useQueryClient()
  const toast = useToast()
  const [f, setF] = useState({ title: d?.title ?? '', project_id: d?.project_id ?? '', client_name: d?.client_name ?? '', kind: d?.kind ?? 'video', url: d?.url ?? '' })
  const [del, setDel] = useState(false)
  const set = (k: keyof typeof f) => (x: { target: { value: string } }) => setF({ ...f, [k]: x.target.value })
  const save = async (newVersion = false) => {
    if (!f.title.trim()) { toast('Dê um nome ao material.'); return null }
    if (f.url && !/^https?:\/\//i.test(f.url)) { toast('O link precisa começar com https://'); return null }
    const v = { ...f, project_id: f.project_id || null, url: f.url || null, ...(newVersion && d ? { version: d.version + 1, status: 'Aguardando aprovação', client_comment: null, responded_at: null } : {}) }
    const r = d ? await supabase.from('deliverables').update(v).eq('id', d.id).select().single() : await supabase.from('deliverables').insert({ ...v, organization_id: org!.id }).select().single()
    if (r.error) { toast('Não foi possível salvar.'); return null }
    qc.invalidateQueries({ queryKey: ['deliverables'] })
    return r.data as Deliverable
  }
  const remove = async () => { await supabase.from('deliverables').delete().eq('id', d!.id); qc.invalidateQueries({ queryKey: ['deliverables'] }); onDone() }
  return (
    <form className="stack" onSubmit={async (e) => { e.preventDefault(); const s = await save(); if (s) { if (!d) copy(publicUrl(`/aprovar/${s.public_token}`), toast, 'Salvo. Link de aprovação copiado.'); else toast('Salvo.'); onDone() } }}>
      <h2>{d ? d.title : 'Enviar para aprovação'}</h2>
      {d?.client_comment && <div className="card" style={{ background: 'var(--fill-2)', boxShadow: 'none' }}><span className="small muted">Comentário do cliente{d.responded_at ? ' · ' + timeAgo(d.responded_at) : ''}</span><p style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{d.client_comment}</p></div>}
      <div className="form-grid">
        <label className="field full">Nome do material<input className="input" value={f.title} onChange={set('title')} placeholder="Ex.: Teaser do casamento" required /></label>
        <label className="field">Projeto<select className="input" value={f.project_id} onChange={(e) => { const p = projects.data?.find((x) => x.id === e.target.value); setF({ ...f, project_id: e.target.value, client_name: p?.client_name || f.client_name }) }}><option value="">Sem projeto</option>{(projects.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="field">Cliente<input className="input" value={f.client_name} onChange={set('client_name')} /></label>
        <label className="field">Tipo<select className="input" value={f.kind} onChange={set('kind')}>{Object.entries(KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="field full">Link do material<input className="input" type="url" value={f.url} onChange={set('url')} placeholder="YouTube, Vimeo, Google Drive, galeria…" /></label>
      </div>
      <p className="small muted" style={{ margin: 0 }}>Links do YouTube e do Vimeo abrem com o vídeo na própria página de aprovação.</p>
      <div className="row wrap">
        <button className="btn primary">{d ? 'Salvar' : 'Salvar e copiar link'}</button>
        {d && <button type="button" className="btn" onClick={() => copy(publicUrl(`/aprovar/${d.public_token}`), toast)}><Link2 />Copiar link</button>}
        {d?.status === 'Ajustes pedidos' && <button type="button" className="btn" onClick={async () => { if (await save(true)) { toast('Nova versão enviada. O link continua o mesmo.'); onDone() } }}>Enviar nova versão</button>}
        {d && !del && <button type="button" className="btn danger" onClick={() => setDel(true)}>Excluir</button>}
        {del && <><span className="small">Excluir?</span><button type="button" className="btn danger" onClick={remove}>Sim, excluir</button></>}
      </div>
    </form>
  )
}

const embed = (url?: string | null) => {
  if (!url) return null
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{6,})/)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}${vm[2] ? '?h=' + vm[2] : ''}`
  return null
}

export function PublicApproval() {
  const { token } = useParams()
  const [d, setD] = useState<null | false | { title: string; client_name: string; kind: string; url: string | null; version: number; status: string; client_comment: string | null; studio: string }>(null)
  const [comment, setComment] = useState('')
  const [err, setErr] = useState('')
  const [asking, setAsking] = useState(false)
  const load = () => supabase.rpc('public_deliverable', { p_token: token }).then(({ data }) => setD(data ?? false))
  useEffect(() => { load() }, [token]) // eslint-disable-line react-hooks/exhaustive-deps
  if (d === null) return <PublicShell><Skeleton h={200} n={1} /></PublicShell>
  if (d === false) return <PublicShell><Empty title="Material não encontrado" text="Confira o link com quem enviou." /></PublicShell>
  const respond = async (approve: boolean) => {
    setErr('')
    const { data, error } = await supabase.rpc('public_deliverable_respond', { p_token: token, p_approve: approve, p_comment: comment })
    if (error) { setErr('Conte o que precisa ser ajustado.'); return }
    if (!data) { setErr('Este material não está mais aberto para resposta.'); return }
    setAsking(false); setComment(''); load()
  }
  const src = embed(d.url)
  const open = d.status === 'Aguardando aprovação'
  return (
    <PublicShell studio={d.studio}>
      <p className="small muted" style={{ margin: 0 }}>{d.client_name ? d.client_name + ' · ' : ''}Versão {d.version}</p>
      <h1 style={{ margin: '6px 0 20px' }}>{d.title}</h1>
      {src ? <div className="player"><iframe src={src} title={d.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /></div>
        : d.url ? <a className="btn primary" href={d.url} target="_blank" rel="noreferrer">Abrir material</a> : <p className="muted">O link do material ainda não foi adicionado.</p>}
      <div style={{ marginTop: 24 }}>
        {d.status === 'Aprovado' || d.status === 'Entregue' ? <div className="card"><b>Aprovado. Obrigado!</b><p className="small muted" style={{ marginBottom: 0 }}>{d.studio} já foi avisado.</p></div>
          : d.status === 'Ajustes pedidos' ? <div className="card"><b>Ajustes enviados.</b><p className="small muted" style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{d.client_comment}</p><p className="small muted" style={{ marginBottom: 0 }}>Você vai receber a nova versão neste mesmo link.</p></div>
          : open && (asking ? (
            <form className="card stack" onSubmit={(e) => { e.preventDefault(); respond(false) }}>
              <label className="field">O que precisa ajustar?<textarea className="input" rows={5} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Se for vídeo, cite o minuto. Ex.: 0:42 trocar a música" required /></label>
              {err && <p className="small" style={{ color: 'var(--bad)', margin: 0 }}>{err}</p>}
              <div className="row wrap"><button className="btn primary">Enviar ajustes</button><button type="button" className="btn plain" onClick={() => setAsking(false)}>Voltar</button></div>
            </form>
          ) : (
            <div className="row wrap">
              <button className="btn primary" onClick={() => respond(true)}><CheckCircle2 />Aprovar</button>
              <button className="btn" onClick={() => setAsking(true)}>Pedir ajustes</button>
              {err && <p className="small" style={{ color: 'var(--bad)', margin: 0 }}>{err}</p>}
            </div>
          ))}
      </div>
    </PublicShell>
  )
}

/* ───────── Arquivos ───────── */
type FileRow = { id: string; name: string; path: string; size: number; mime: string | null; project_id: string | null; uploaded_by: string | null; created_at: string }
const kb = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB')

export function Files() {
  const { org, members } = useSession()
  const q = useTable<FileRow>('files', [{ col: 'created_at', asc: false }])
  const projects = useProjects()
  const qc = useQueryClient()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [proj, setProj] = useState('')
  const [busy, setBusy] = useState('')
  const [del, setDel] = useState<string | null>(null)
  const upload = async (list: FileList | null) => {
    if (!list?.length) return
    for (const file of Array.from(list)) {
      if (file.size > 50 * 1048576) { toast(`${file.name} passa de 50 MB. Para arquivos brutos, use um link do Drive.`); continue }
      setBusy(file.name)
      const path = `${org!.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\- ]/g, '_')}`
      const up = await supabase.storage.from('files').upload(path, file, { contentType: file.type || undefined })
      if (up.error) { toast(`Não foi possível enviar ${file.name}.`); continue }
      await supabase.from('files').insert({ organization_id: org!.id, name: file.name, path, size: file.size, mime: file.type || null, project_id: proj || null })
    }
    setBusy(''); qc.invalidateQueries({ queryKey: ['files'] }); if (input.current) input.current.value = ''
  }
  const download = async (f: FileRow) => {
    const { data } = await supabase.storage.from('files').createSignedUrl(f.path, 120, { download: f.name })
    if (data?.signedUrl) window.location.href = data.signedUrl; else toast('Não foi possível baixar.')
  }
  const remove = async (f: FileRow) => { await supabase.storage.from('files').remove([f.path]); await supabase.from('files').delete().eq('id', f.id); setDel(null); qc.invalidateQueries({ queryKey: ['files'] }) }
  const rows = (q.data ?? []).filter((f) => !proj || f.project_id === proj)
  return (
    <>
      <PageHead title="Arquivos" sub="Contratos, referências, logos e materiais por projeto. Até 50 MB por arquivo."
        action={<><input ref={input} type="file" multiple hidden onChange={(e) => upload(e.target.files)} /><button className="btn primary" disabled={!!busy} onClick={() => input.current?.click()}><Upload />{busy ? 'Enviando…' : 'Enviar arquivos'}</button></>} />
      <label className="field" style={{ maxWidth: 320, marginBottom: 16 }}>Projeto<select className="input" value={proj} onChange={(e) => setProj(e.target.value)}><option value="">Todos os arquivos</option>{(projects.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <div className="group"
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files) }}>
        {q.isLoading ? <div style={{ padding: 16 }}><Skeleton /></div> : rows.length ? rows.map((f) => (
          <div className="item" key={f.id}>
            <span className="avatar"><FolderOpen style={{ width: 16 }} /></span>
            <span className="grow" style={{ minWidth: 0 }}><span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
              <span className="sub">{[kb(f.size), projects.data?.find((p) => p.id === f.project_id)?.name, memberName(members, f.uploaded_by), ddmm(f.created_at.slice(0, 10))].filter(Boolean).join(' · ')}</span></span>
            {del === f.id ? <><button className="btn danger small" onClick={() => remove(f)}>Excluir</button><button className="btn plain small" onClick={() => setDel(null)}>Cancelar</button></>
              : <><button className="btn icon plain" aria-label={`Baixar ${f.name}`} onClick={() => download(f)}><Download /></button><button className="btn icon plain" aria-label={`Excluir ${f.name}`} onClick={() => setDel(f.id)}><Trash2 /></button></>}
          </div>
        )) : <Empty icon={<FolderOpen />} title="Nenhum arquivo" text="Envie pelo botão ou arraste os arquivos para cá." />}
      </div>
    </>
  )
}
