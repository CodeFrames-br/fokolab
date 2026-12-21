import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FileText, Plus, Trash2, Link2, MessageCircle, FolderPlus, Receipt } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/session'
import { notify, useTable } from '../lib/data'
import { brl, ddmm, addDays, toCents } from '../lib/format'
import { allowedTypes, BRIEFING, PROJECT_TYPES, type ProjectType } from '../lib/domain'
import { useToast } from '../lib/toast'
import { Empty, PageHead, Seg, Skeleton } from '../components/ui'
import type { Client } from './Clients'
import { waLink } from './Clients'

export type Proposal = { id: string; number: number; title: string; client_id: string | null; client_name: string; opportunity_id: string | null; project_type: ProjectType | null; status: 'rascunho' | 'enviado' | 'aprovado' | 'recusado'; intro: string | null; terms: string | null; valid_until: string | null; discount_cents: number; public_token: string; accepted_name: string | null; accepted_at: string | null; project_id: string | null; created_at: string }
type Item = { id?: string; description: string; quantity: string; unit: string }
export const P_STATUS: Record<Proposal['status'], string> = { rascunho: 'Rascunho', enviado: 'Enviado', aprovado: 'Aprovado', recusado: 'Recusado' }
export const publicUrl = (path: string) => `${location.origin}${path}`
export async function copy(text: string, toast: (m: string) => void, msg = 'Link copiado.') {
  try { await navigator.clipboard.writeText(text); toast(msg) } catch { window.prompt('Copie o link:', text) }
}

export default function Proposals() {
  const list = useTable<Proposal>('proposals', [{ col: 'number', asc: false }])
  const totals = useQuery({
    queryKey: ['proposal_items_totals', list.data?.length], enabled: !!list.data?.length,
    queryFn: async () => {
      const { data } = await supabase.from('proposal_items').select('proposal_id, quantity, unit_cents').in('proposal_id', list.data!.map((p) => p.id))
      const t: Record<string, number> = {}
      ;(data ?? []).forEach((i) => (t[i.proposal_id] = (t[i.proposal_id] ?? 0) + Math.round(Number(i.quantity) * i.unit_cents)))
      return t
    },
  })
  const [f, setF] = useState<'todos' | Proposal['status']>('todos')
  const rows = (list.data ?? []).filter((p) => f === 'todos' || p.status === f)
  const sum = (s: Proposal['status']) => (list.data ?? []).filter((p) => p.status === s).reduce((a, p) => a + Math.max(0, (totals.data?.[p.id] ?? 0) - p.discount_cents), 0)
  return (
    <>
      <PageHead title="Orçamentos" sub="Propostas com link para o cliente aprovar." action={<Link className="btn primary" to="/app/orcamentos/novo"><Plus />Novo orçamento</Link>} />
      <div className="stats">
        <div className="card stat"><div className="n">{brl(sum('enviado'))}</div><div className="l">Aguardando resposta</div></div>
        <div className="card stat"><div className="n">{brl(sum('aprovado'))}</div><div className="l">Aprovados</div></div>
        <div className="card stat"><div className="n">{(list.data ?? []).filter((p) => p.status === 'rascunho').length}</div><div className="l">Rascunhos</div></div>
      </div>
      <div style={{ marginBottom: 16 }}><Seg label="Status" value={f} onChange={setF} options={[{ id: 'todos', label: 'Todos' }, ...Object.entries(P_STATUS).map(([id, label]) => ({ id: id as Proposal['status'], label }))]} /></div>
      <div className="group">
        {list.isLoading ? <div style={{ padding: 16 }}><Skeleton /></div> : rows.length ? rows.map((p) => (
          <Link className="item link" key={p.id} to={`/app/orcamentos/${p.id}`}>
            <span className="avatar">#{p.number}</span>
            <span className="grow">{p.title}<span className="sub" style={{ display: 'block' }}>{p.client_name || 'Sem cliente'} · {ddmm(p.created_at.slice(0, 10))}</span></span>
            <b className="small">{brl(Math.max(0, (totals.data?.[p.id] ?? 0) - p.discount_cents))}</b>
            <span className={'pill' + (p.status === 'aprovado' ? ' accent' : '')}>{P_STATUS[p.status]}</span>
          </Link>
        )) : <Empty icon={<FileText />} title="Nenhum orçamento ainda" text="Crie um orçamento do zero ou a partir de uma negociação do CRM." />}
      </div>
    </>
  )
}

export function ProposalEditor() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const isNew = !id || id === 'novo'
  const { org, profile } = useSession()
  const nav = useNavigate()
  const qc = useQueryClient()
  const toast = useToast()
  const clients = useTable<Client>('clients', [{ col: 'name' }])
  const types = allowedTypes(org?.plan)
  const [p, setP] = useState<Partial<Proposal>>({ title: '', client_name: '', status: 'rascunho', discount_cents: 0, valid_until: addDays(15), terms: '50% na aprovação e 50% na entrega.\nAlterações fora do escopo serão orçadas à parte.' })
  const [items, setItems] = useState<Item[]>([{ description: '', quantity: '1', unit: '' }])
  const [discount, setDiscount] = useState('')
  const [loaded, setLoaded] = useState(isNew)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (isNew) {
      const opp = sp.get('opp')
      if (opp) supabase.from('opportunities').select('id, title, service, client_id').eq('id', opp).single().then(({ data }) => {
        if (data) setP((x) => ({ ...x, title: data.service || 'Proposta comercial', client_name: data.title, client_id: data.client_id, opportunity_id: data.id }))
      })
      return
    }
    Promise.all([supabase.from('proposals').select('*').eq('id', id).single(), supabase.from('proposal_items').select('*').eq('proposal_id', id).order('position')]).then(([a, b]) => {
      if (!a.data) { nav('/app/orcamentos'); return }
      setP(a.data); setDiscount(a.data.discount_cents ? String(a.data.discount_cents / 100).replace('.', ',') : '')
      setItems((b.data ?? []).map((i) => ({ id: i.id, description: i.description, quantity: String(i.quantity).replace('.', ','), unit: String(i.unit_cents / 100).replace('.', ',') })))
      setLoaded(true)
    })
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const subtotal = useMemo(() => items.reduce((s, i) => s + Math.round((parseFloat(i.quantity.replace(',', '.')) || 0) * toCents(i.unit)), 0), [items])
  const total = Math.max(0, subtotal - toCents(discount))
  const set = (k: keyof Proposal) => (e: { target: { value: string } }) => setP({ ...p, [k]: e.target.value })
  const setItem = (i: number, k: keyof Item, v: string) => setItems(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  const locked = p.status === 'aprovado'

  const save = async (status?: Proposal['status']) => {
    if (!p.title?.trim()) { toast('Dê um título ao orçamento.'); return null }
    setBusy(true)
    const row = { title: p.title.trim(), client_id: p.client_id ?? null, client_name: p.client_name ?? '', opportunity_id: p.opportunity_id ?? null, project_type: p.project_type || null, status: status ?? p.status, intro: p.intro || null, terms: p.terms || null, valid_until: p.valid_until || null, discount_cents: toCents(discount) }
    const r = isNew ? await supabase.from('proposals').insert({ ...row, organization_id: org!.id, number: 0 }).select().single() : await supabase.from('proposals').update(row).eq('id', id).select().single()
    if (r.error) { setBusy(false); toast('Não foi possível salvar.'); return null }
    const pid = r.data.id
    if (!locked) {
      await supabase.from('proposal_items').delete().eq('proposal_id', pid)
      const valid = items.filter((i) => i.description.trim())
      if (valid.length) await supabase.from('proposal_items').insert(valid.map((i, n) => ({ organization_id: org!.id, proposal_id: pid, description: i.description.trim(), quantity: parseFloat(i.quantity.replace(',', '.')) || 1, unit_cents: toCents(i.unit), position: n })))
    }
    setP(r.data); setBusy(false)
    qc.invalidateQueries({ queryKey: ['proposals'] }); qc.invalidateQueries({ queryKey: ['proposal_items_totals'] })
    if (isNew) nav(`/app/orcamentos/${pid}`, { replace: true })
    return r.data as Proposal
  }
  const onSubmit = async (e: FormEvent) => { e.preventDefault(); if (await save()) toast('Orçamento salvo.') }
  const send = async () => {
    const s = await save(p.status === 'rascunho' ? 'enviado' : undefined)
    if (s) copy(publicUrl(`/p/${s.public_token}`), toast, 'Orçamento enviado. Link copiado para mandar ao cliente.')
  }
  const client = clients.data?.find((c) => c.id === p.client_id)
  const wa = p.public_token && p.status !== 'rascunho' ? waLink(client?.whatsapp ?? client?.phone, `Olá! Segue o orçamento "${p.title}": ${publicUrl(`/p/${p.public_token}`)}`) : null

  const toProject = async () => {
    if (!p.id) return
    const type = (p.project_type && types.includes(p.project_type) ? p.project_type : types[0]) as ProjectType
    const { data: pr, error } = await supabase.from('projects').insert({ organization_id: org!.id, name: p.title, client_name: p.client_name ?? '', type, budget_ref: `Orçamento #${p.number}` }).select().single()
    if (error) { toast('Não foi possível criar o projeto.'); return }
    await supabase.from('briefing_items').insert(BRIEFING[type].map((q, i) => ({ organization_id: org!.id, project_id: pr.id, question: q, position: i })))
    await supabase.from('project_private').insert({ project_id: pr.id, organization_id: org!.id, budget_value_cents: total })
    await supabase.from('proposals').update({ project_id: pr.id }).eq('id', p.id)
    notify(org!.id, `${profile?.full_name} criou o projeto ${pr.name} a partir do orçamento #${p.number}`)
    qc.invalidateQueries({ queryKey: ['projects'] })
    nav(`/app/projetos/${pr.id}?etapa=briefing`)
  }
  const toCharge = () => nav(`/app/financeiro?novo=receber&valor=${total}&desc=${encodeURIComponent(`Orçamento #${p.number} · ${p.title}`)}&cliente=${encodeURIComponent(p.client_name ?? '')}&proposta=${p.id}`)

  if (!loaded) return <Skeleton h={80} n={3} />
  return (
    <>
      <PageHead title={isNew ? 'Novo orçamento' : `Orçamento #${p.number}`} sub={p.status ? <span className={'pill' + (p.status === 'aprovado' ? ' accent' : '')}>{P_STATUS[p.status as Proposal['status']]}{p.accepted_name ? ` por ${p.accepted_name}` : ''}</span> : undefined} back={{ to: '/app/orcamentos', label: 'Orçamentos' }} />
      <form className="stack" style={{ gap: 20, maxWidth: 860 }} onSubmit={onSubmit}>
        <div className="card form-grid">
          <label className="field full">Título<input className="input" value={p.title ?? ''} onChange={set('title')} placeholder="Ex.: Pacote mensal de conteúdo" required disabled={locked} /></label>
          <label className="field">Cliente cadastrado
            <select className="input" value={p.client_id ?? ''} disabled={locked} onChange={(e) => { const c = clients.data?.find((x) => x.id === e.target.value); setP({ ...p, client_id: c?.id ?? null, client_name: c?.name ?? p.client_name }) }}>
              <option value="">Nenhum</option>{(clients.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></label>
          <label className="field">Nome que aparece na proposta<input className="input" value={p.client_name ?? ''} onChange={set('client_name')} disabled={locked} /></label>
          <label className="field">Tipo de projeto<select className="input" value={p.project_type ?? ''} onChange={set('project_type')} disabled={locked}><option value="">Não definido</option>{types.map((t) => <option key={t} value={t}>{PROJECT_TYPES[t].name}</option>)}</select></label>
          <label className="field">Válido até<input className="input" type="date" value={p.valid_until ?? ''} onChange={set('valid_until')} disabled={locked} /></label>
          <label className="field full">Apresentação<textarea className="input" value={p.intro ?? ''} onChange={set('intro')} placeholder="Uma mensagem curta para o cliente." disabled={locked} /></label>
        </div>

        <div className="card stack">
          <h3 style={{ margin: 0 }}>Itens</h3>
          {items.map((it, i) => (
            <div key={i} className="row wrap" style={{ gap: 8, alignItems: 'flex-end' }}>
              <label className="field grow" style={{ minWidth: 200 }}>Descrição<input className="input" value={it.description} onChange={(e) => setItem(i, 'description', e.target.value)} disabled={locked} /></label>
              <label className="field" style={{ width: 90 }}>Qtd.<input className="input" inputMode="decimal" value={it.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} disabled={locked} /></label>
              <label className="field" style={{ width: 140 }}>Valor unit. (R$)<input className="input" inputMode="decimal" value={it.unit} onChange={(e) => setItem(i, 'unit', e.target.value)} placeholder="0,00" disabled={locked} /></label>
              {!locked && <button type="button" className="btn icon plain" aria-label="Remover item" onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 /></button>}
            </div>
          ))}
          {!locked && <button type="button" className="btn plain" style={{ alignSelf: 'flex-start' }} onClick={() => setItems([...items, { description: '', quantity: '1', unit: '' }])}><Plus />Adicionar item</button>}
          <div className="row wrap" style={{ justifyContent: 'flex-end', gap: 16, borderTop: '.5px solid var(--sep)', paddingTop: 16 }}>
            <span className="small muted">Subtotal {brl(subtotal)}</span>
            <label className="row small" style={{ gap: 8 }}>Desconto R$<input className="input" style={{ width: 110 }} inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0,00" disabled={locked} /></label>
            <b style={{ fontSize: 22 }}>{brl(total)}</b>
          </div>
        </div>

        <div className="card"><label className="field">Condições<textarea className="input" rows={4} value={p.terms ?? ''} onChange={set('terms')} disabled={locked} /></label></div>

        <div className="row wrap">
          {!locked && <button className="btn primary" disabled={busy}>Salvar</button>}
          {!locked && <button type="button" className="btn" disabled={busy} onClick={send}><Link2 />{p.status === 'rascunho' ? 'Enviar e copiar link' : 'Copiar link'}</button>}
          {locked && <button type="button" className="btn" onClick={() => copy(publicUrl(`/p/${p.public_token}`), toast)}><Link2 />Copiar link</button>}
          {wa && <a className="btn" href={wa} target="_blank" rel="noreferrer"><MessageCircle />Enviar no WhatsApp</a>}
          {p.status === 'enviado' && <button type="button" className="btn" onClick={async () => { await save('aprovado'); toast('Marcado como aprovado.') }}>Marcar como aprovado</button>}
          {p.status === 'enviado' && <button type="button" className="btn danger" onClick={async () => { await save('recusado'); toast('Marcado como recusado.') }}>Recusado</button>}
          {p.status === 'recusado' && <button type="button" className="btn" onClick={() => save('rascunho')}>Reabrir</button>}
          {locked && !p.project_id && <button type="button" className="btn primary" onClick={toProject}><FolderPlus />Criar projeto</button>}
          {locked && p.project_id && <Link className="btn" to={`/app/projetos/${p.project_id}`}><FolderPlus />Abrir projeto</Link>}
          {locked && <button type="button" className="btn" onClick={toCharge}><Receipt />Gerar cobrança</button>}
          {locked && <button type="button" className="btn plain" onClick={() => save('enviado')}>Desfazer aprovação</button>}
        </div>
      </form>
    </>
  )
}

/** Página pública: o cliente vê e aprova o orçamento */
export function PublicProposal() {
  const { token } = useParams()
  const [d, setD] = useState<null | false | { number: number; title: string; client_name: string; status: string; intro: string | null; terms: string | null; valid_until: string | null; discount_cents: number; accepted_name: string | null; studio: string; items: { description: string; quantity: number; unit_cents: number }[] }>(null)
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const load = () => supabase.rpc('public_proposal', { p_token: token }).then(({ data }) => setD(data ?? false))
  useEffect(() => { load() }, [token]) // eslint-disable-line react-hooks/exhaustive-deps
  if (d === null) return <PublicShell><Skeleton h={80} n={3} /></PublicShell>
  if (d === false) return <PublicShell><Empty title="Orçamento não encontrado" text="Confira o link com quem enviou." /></PublicShell>
  const subtotal = d.items.reduce((s, i) => s + Math.round(i.quantity * i.unit_cents), 0)
  const accept = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    const { data, error } = await supabase.rpc('public_proposal_accept', { p_token: token, p_name: name })
    if (error) { setErr(error.message.includes('nome') ? 'Digite seu nome completo.' : 'Não foi possível aprovar agora.'); return }
    if (!data) { setErr('Este orçamento não está mais aberto para aprovação.'); return }
    load()
  }
  return (
    <PublicShell studio={d.studio}>
      <p className="small muted" style={{ margin: 0 }}>Orçamento #{d.number}{d.client_name ? ` · ${d.client_name}` : ''}</p>
      <h1 style={{ margin: '6px 0 12px' }}>{d.title}</h1>
      {d.intro && <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-2)' }}>{d.intro}</p>}
      <div className="group" style={{ margin: '20px 0' }}>
        {d.items.map((i, n) => (
          <div className="item" key={n}><span className="grow">{i.description}{i.quantity !== 1 && <span className="sub"> · {String(i.quantity).replace('.', ',')} × {brl(i.unit_cents)}</span>}</span><b>{brl(Math.round(i.quantity * i.unit_cents))}</b></div>
        ))}
        {d.discount_cents > 0 && <div className="item"><span className="grow muted">Desconto</span><span>− {brl(d.discount_cents)}</span></div>}
        <div className="item"><b className="grow">Total</b><b style={{ fontSize: 22 }}>{brl(Math.max(0, subtotal - d.discount_cents))}</b></div>
      </div>
      {d.terms && <><h3>Condições</h3><p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-2)' }}>{d.terms}</p></>}
      {d.valid_until && <p className="small muted">Válido até {ddmm(d.valid_until)}/{d.valid_until.slice(0, 4)}.</p>}
      {d.status === 'aprovado' ? (
        <div className="card" style={{ marginTop: 20 }}><b>Aprovado{d.accepted_name ? ` por ${d.accepted_name}` : ''}.</b><p className="small muted" style={{ marginBottom: 0 }}>{d.studio} já foi avisado e vai seguir com os próximos passos.</p></div>
      ) : d.status === 'enviado' ? (
        <form className="card stack" style={{ marginTop: 20 }} onSubmit={accept}>
          <h3 style={{ margin: 0 }}>Aprovar orçamento</h3>
          <label className="field">Seu nome completo<input className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={3} /></label>
          {err && <p className="small" style={{ color: 'var(--bad)', margin: 0 }}>{err}</p>}
          <button className="btn primary" style={{ alignSelf: 'flex-start' }}>Aprovar</button>
        </form>
      ) : <p className="small muted">Este orçamento não está aberto para aprovação.</p>}
    </PublicShell>
  )
}

export function PublicShell({ studio, children }: { studio?: string; children: React.ReactNode }) {
  return (
    <div className="public">
      <main>
        {studio && <p className="public-brand">{studio}</p>}
        {children}
        <p className="small faint" style={{ marginTop: 40, textAlign: 'center' }}>Enviado pelo <a href="/" style={{ color: 'inherit' }}>fokolab</a></p>
      </main>
    </div>
  )
}
