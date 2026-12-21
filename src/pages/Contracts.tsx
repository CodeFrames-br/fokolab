import { useState, type FormEvent } from 'react'
import { FileSignature, Plus, CalendarX } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/session'
import { useTable } from '../lib/data'
import { brl, ddmm, today, toCents, fromIso, iso } from '../lib/format'
import { useToast } from '../lib/toast'
import { Empty, PageHead, Seg, Sheet, Skeleton } from '../components/ui'
import type { Client } from './Clients'

export type Contract = { id: string; client_id: string | null; client_name: string; title: string; kind: 'mensal' | 'evento' | 'projeto'; status: 'rascunho' | 'ativo' | 'pausado' | 'encerrado'; start_on: string; end_on: string | null; event_on: string | null; notes: string | null; created_at: string }
const KIND = { mensal: 'Mensal (conteúdo)', evento: 'Evento (casamento)', projeto: 'Projeto avulso' }
const STATUS = { rascunho: 'Rascunho', ativo: 'Ativo', pausado: 'Pausado', encerrado: 'Encerrado' }

export default function Contracts() {
  const q = useTable<Contract>('contracts', [{ col: 'created_at', asc: false }])
  const [f, setF] = useState<'ativos' | 'todos'>('ativos')
  const [open, setOpen] = useState<Contract | 'new' | null>(null)
  const rows = (q.data ?? []).filter((c) => f === 'todos' || c.status === 'ativo' || c.status === 'rascunho')
  const booked = (q.data ?? []).filter((c) => c.event_on && c.event_on >= today() && c.status !== 'encerrado').sort((a, b) => a.event_on!.localeCompare(b.event_on!))
  return (
    <>
      <PageHead title="Contratos" sub="Mensais, por evento ou por projeto." action={<button className="btn primary" onClick={() => setOpen('new')}><Plus />Novo contrato</button>} />
      {booked.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="row" style={{ gap: 8, marginBottom: 8 }}><CalendarX style={{ width: 18 }} /><b>Datas já vendidas</b></div>
          <div className="row wrap" style={{ gap: 8 }}>{booked.map((c) => <span key={c.id} className="pill">{ddmm(c.event_on)}/{c.event_on!.slice(2, 4)} · {c.client_name || c.title}</span>)}</div>
        </div>
      )}
      <div style={{ marginBottom: 16 }}><Seg label="Filtro" value={f} onChange={setF} options={[{ id: 'ativos', label: 'Em andamento' }, { id: 'todos', label: 'Todos' }]} /></div>
      <div className="group">
        {q.isLoading ? <div style={{ padding: 16 }}><Skeleton /></div> : rows.length ? rows.map((c) => (
          <div className="item link" key={c.id} onClick={() => setOpen(c)}>
            <span className="avatar"><FileSignature style={{ width: 16 }} /></span>
            <span className="grow">{c.title}<span className="sub" style={{ display: 'block' }}>{[c.client_name, KIND[c.kind], c.event_on ? 'Evento ' + ddmm(c.event_on) : 'Desde ' + ddmm(c.start_on)].filter(Boolean).join(' · ')}</span></span>
            <span className={'pill' + (c.status === 'ativo' ? ' accent' : '')}>{STATUS[c.status]}</span>
          </div>
        )) : <Empty icon={<FileSignature />} title="Nenhum contrato" text="Registre contratos mensais e de eventos para acompanhar datas e parcelas." />}
      </div>
      <Sheet open={!!open} onClose={() => setOpen(null)} label="Contrato">
        {open && <ContractForm c={open === 'new' ? null : open} all={q.data ?? []} onDone={() => setOpen(null)} />}
      </Sheet>
    </>
  )
}

function ContractForm({ c, all, onDone }: { c: Contract | null; all: Contract[]; onDone: () => void }) {
  const { org, isOwner } = useSession()
  const qc = useQueryClient()
  const toast = useToast()
  const clients = useTable<Client>('clients', [{ col: 'name' }])
  const [f, setF] = useState({ title: c?.title ?? '', client_id: c?.client_id ?? '', client_name: c?.client_name ?? '', kind: c?.kind ?? 'mensal', status: c?.status ?? 'ativo', start_on: c?.start_on ?? today(), end_on: c?.end_on ?? '', event_on: c?.event_on ?? '', notes: c?.notes ?? '' })
  const [inst, setInst] = useState({ value: '', count: '1', first: today() })
  const [del, setDel] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const clash = f.event_on ? all.find((x) => x.id !== c?.id && x.event_on === f.event_on && x.status !== 'encerrado') : null

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const v = { ...f, client_id: f.client_id || null, end_on: f.end_on || null, event_on: f.kind === 'evento' ? f.event_on || null : null, notes: f.notes || null }
    const r = c ? await supabase.from('contracts').update(v).eq('id', c.id).select().single() : await supabase.from('contracts').insert({ ...v, organization_id: org!.id }).select().single()
    if (r.error) { toast('Não foi possível salvar.'); return }
    if (isOwner && !c && toCents(inst.value) > 0) await makeInstallments(r.data.id)
    qc.invalidateQueries({ queryKey: ['contracts'] }); toast('Contrato salvo.'); onDone()
  }
  const makeInstallments = async (cid: string) => {
    const n = Math.max(1, Math.min(60, parseInt(inst.count) || 1))
    const each = Math.floor(toCents(inst.value) / n), rest = toCents(inst.value) - each * n
    const start = fromIso(inst.first)
    const rows = Array.from({ length: n }, (_, i) => {
      const d = new Date(start); d.setMonth(d.getMonth() + i)
      return { organization_id: org!.id, contract_id: cid, client_id: f.client_id || null, client_name: f.client_name, description: `${f.title}${n > 1 ? ` · parcela ${i + 1}/${n}` : ''}`, amount_cents: each + (i === n - 1 ? rest : 0), due_on: iso(d) }
    })
    const { error } = await supabase.from('receivables').insert(rows)
    if (error) toast('Contrato salvo, mas as parcelas não foram criadas.')
    else { qc.invalidateQueries({ queryKey: ['receivables'] }); toast(`${n} parcela${n > 1 ? 's' : ''} criada${n > 1 ? 's' : ''} no Financeiro.`) }
  }
  const remove = async () => { await supabase.from('contracts').delete().eq('id', c!.id); qc.invalidateQueries({ queryKey: ['contracts'] }); toast('Contrato excluído.'); onDone() }

  return (
    <form className="stack" onSubmit={save}>
      <h2>{c ? c.title : 'Novo contrato'}</h2>
      <div className="form-grid">
        <label className="field full">Título<input className="input" value={f.title} onChange={set('title')} placeholder="Ex.: Social media mensal, Casamento Ana e Pedro" required /></label>
        <label className="field">Cliente<select className="input" value={f.client_id} onChange={(e) => { const x = clients.data?.find((k) => k.id === e.target.value); setF({ ...f, client_id: e.target.value, client_name: x?.name ?? f.client_name }) }}><option value="">Não cadastrado</option>{(clients.data ?? []).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>
        <label className="field">Nome do cliente<input className="input" value={f.client_name} onChange={set('client_name')} /></label>
        <label className="field">Tipo<select className="input" value={f.kind} onChange={set('kind')}>{Object.entries(KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="field">Status<select className="input" value={f.status} onChange={set('status')}>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="field">Início<input className="input" type="date" value={f.start_on} onChange={set('start_on')} required /></label>
        <label className="field">Fim (opcional)<input className="input" type="date" value={f.end_on} onChange={set('end_on')} /></label>
        {f.kind === 'evento' && <label className="field">Data do evento<input className="input" type="date" value={f.event_on} onChange={set('event_on')} /></label>}
        {clash && <p className="small full" style={{ color: 'var(--bad)', margin: 0 }}>Atenção: {ddmm(f.event_on)} já está vendida para "{clash.title}".</p>}
        <label className="field full">Observações<textarea className="input" value={f.notes} onChange={set('notes')} /></label>
      </div>
      {isOwner && !c && (
        <div className="card stack" style={{ background: 'var(--fill-2)', boxShadow: 'none' }}>
          <b>Parcelas (opcional)</b>
          <p className="small muted" style={{ margin: 0 }}>Vira cobrança no Financeiro, uma por mês, com vencimento editável depois.</p>
          <div className="form-grid">
            <label className="field">Valor total (R$)<input className="input" inputMode="decimal" value={inst.value} onChange={(e) => setInst({ ...inst, value: e.target.value })} placeholder="0,00" /></label>
            <label className="field">Nº de parcelas<input className="input" type="number" min={1} max={60} value={inst.count} onChange={(e) => setInst({ ...inst, count: e.target.value })} /></label>
            <label className="field">1º vencimento<input className="input" type="date" value={inst.first} onChange={(e) => setInst({ ...inst, first: e.target.value })} /></label>
          </div>
          {toCents(inst.value) > 0 && <span className="small">{inst.count}× de {brl(Math.floor(toCents(inst.value) / Math.max(1, parseInt(inst.count) || 1)))}</span>}
        </div>
      )}
      <div className="row wrap">
        <button className="btn primary">Salvar</button>
        {c && !del && <button type="button" className="btn danger" onClick={() => setDel(true)}>Excluir</button>}
        {del && <><span className="small">Excluir este contrato? As cobranças continuam no Financeiro.</span><button type="button" className="btn danger" onClick={remove}>Sim, excluir</button></>}
      </div>
    </form>
  )
}
