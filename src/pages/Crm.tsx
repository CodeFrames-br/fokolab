import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, MessageCircle } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/session'
import { useTable } from '../lib/data'
import { brl, ddmm, today, toCents } from '../lib/format'
import { useToast } from '../lib/toast'
import { PageHead, Sheet, Skeleton } from '../components/ui'
import { waLink } from './Clients'

type Stage = { id: string; name: string; position: number; kind: 'aberta' | 'ganha' | 'perdida' }
export type Opp = { id: string; stage_id: string; title: string; contact_name: string | null; phone: string | null; email: string | null; instagram: string | null; source: string | null; service: string | null; next_step: string | null; next_on: string | null; notes: string | null; lost_reason: string | null; client_id: string | null; position: number; created_at: string }
const SOURCES = ['Instagram', 'Indicação', 'WhatsApp', 'Site', 'Google', 'Evento', 'Outro']

function useValues() {
  const { org, isOwner } = useSession()
  return useQuery({
    queryKey: ['opportunity_private', org?.id], enabled: !!org && isOwner,
    queryFn: async () => Object.fromEntries(((await supabase.from('opportunity_private').select('opportunity_id, value_cents').eq('organization_id', org!.id)).data ?? []).map((r) => [r.opportunity_id, r.value_cents as number])),
  })
}

export default function Crm() {
  const { isOwner } = useSession()
  const stages = useTable<Stage>('crm_stages', [{ col: 'position' }])
  const opps = useTable<Opp>('opportunities', [{ col: 'position' }, { col: 'created_at', asc: false }])
  const values = useValues()
  const qc = useQueryClient()
  const [open, setOpen] = useState<Opp | { stage_id: string } | null>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const td = today()

  const move = async (id: string, stage_id: string) => {
    await supabase.from('opportunities').update({ stage_id }).eq('id', id)
    qc.invalidateQueries({ queryKey: ['opportunities'] })
  }
  const total = (sid: string) => (opps.data ?? []).filter((o) => o.stage_id === sid).reduce((s, o) => s + (values.data?.[o.id] ?? 0), 0)

  return (
    <>
      <PageHead title="CRM" sub="Suas negociações, do primeiro contato ao fechado."
        action={<button className="btn primary" onClick={() => stages.data?.[0] && setOpen({ stage_id: stages.data[0].id })}><Plus />Nova negociação</button>} />
      {stages.isLoading || opps.isLoading ? <Skeleton h={220} n={1} /> : (
        <div className="kanban">
          {(stages.data ?? []).map((s) => {
            const items = (opps.data ?? []).filter((o) => o.stage_id === s.id)
            return (
              <section key={s.id} className={'kcol' + (drag ? ' droppable' : '')} aria-label={s.name}
                onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag) move(drag, s.id); setDrag(null) }}>
                <header><b>{s.name}</b><span className="small muted">{items.length}{isOwner && total(s.id) > 0 ? ' · ' + brl(total(s.id)) : ''}</span></header>
                {items.map((o) => (
                  <button key={o.id} className="kcard" draggable onDragStart={() => setDrag(o.id)} onDragEnd={() => setDrag(null)} onClick={() => setOpen(o)}>
                    <b>{o.title}</b>
                    {o.contact_name && <span className="sub">{o.contact_name}</span>}
                    <span className="row wrap" style={{ gap: 6 }}>
                      {isOwner && values.data?.[o.id] ? <span className="pill accent">{brl(values.data[o.id])}</span> : null}
                      {o.next_on && <span className="pill" style={{ color: o.next_on < td && s.kind === 'aberta' ? 'var(--bad)' : undefined }}>{o.next_step ? o.next_step + ' · ' : ''}{ddmm(o.next_on)}</span>}
                    </span>
                  </button>
                ))}
                <button className="btn plain small" onClick={() => setOpen({ stage_id: s.id })}><Plus />Adicionar</button>
              </section>
            )
          })}
        </div>
      )}
      <p className="small faint" style={{ marginTop: 12 }}>No computador, arraste os cartões entre as colunas. No celular, mude a etapa dentro do cartão.</p>
      <Sheet open={!!open} onClose={() => setOpen(null)} label="Negociação">
        {open && <OppForm o={'id' in open ? open : null} stageId={open.stage_id} stages={stages.data ?? []} value={'id' in open ? values.data?.[open.id] : undefined} onDone={() => setOpen(null)} />}
      </Sheet>
    </>
  )
}

function OppForm({ o, stageId, stages, value, onDone }: { o: Opp | null; stageId: string; stages: Stage[]; value?: number; onDone: () => void }) {
  const { org, isOwner } = useSession()
  const qc = useQueryClient()
  const toast = useToast()
  const nav = useNavigate()
  const [f, setF] = useState({ title: o?.title ?? '', contact_name: o?.contact_name ?? '', phone: o?.phone ?? '', email: o?.email ?? '', instagram: o?.instagram ?? '', source: o?.source ?? '', service: o?.service ?? '', stage_id: o?.stage_id ?? stageId, next_step: o?.next_step ?? '', next_on: o?.next_on ?? '', notes: o?.notes ?? '', lost_reason: o?.lost_reason ?? '', value: value != null ? String(value / 100).replace('.', ',') : '' })
  const [del, setDel] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const stage = stages.find((s) => s.id === f.stage_id)
  const refresh = () => { qc.invalidateQueries({ queryKey: ['opportunities'] }); qc.invalidateQueries({ queryKey: ['opportunity_private'] }) }

  const persist = async () => {
    const { value: val, ...rest } = f
    const v = Object.fromEntries(Object.entries(rest).map(([k, x]) => [k, x === '' && k !== 'title' ? null : x]))
    const r = o ? await supabase.from('opportunities').update(v).eq('id', o.id).select().single() : await supabase.from('opportunities').insert({ ...v, organization_id: org!.id }).select().single()
    if (r.error) throw r.error
    if (isOwner) await supabase.from('opportunity_private').upsert({ opportunity_id: r.data.id, organization_id: org!.id, value_cents: val ? toCents(val) : null })
    refresh()
    return r.data as Opp
  }
  const save = async (e: FormEvent) => { e.preventDefault(); try { await persist(); toast('Negociação salva.'); onDone() } catch { toast('Não foi possível salvar.') } }
  const toClient = async () => {
    const saved = await persist()
    const c = await supabase.from('clients').insert({ organization_id: org!.id, name: f.title, contact_name: f.contact_name || null, whatsapp: f.phone || null, email: f.email || null, instagram: f.instagram || null }).select().single()
    if (c.error) { toast(/unique|duplicate/i.test(c.error.message) ? 'Já existe um cliente com esse nome.' : 'Não foi possível criar o cliente.'); return }
    await supabase.from('opportunities').update({ client_id: c.data.id }).eq('id', saved.id)
    qc.invalidateQueries({ queryKey: ['clients'] }); refresh(); toast('Cliente criado a partir da negociação.')
  }
  const toProposal = async () => { const saved = await persist(); onDone(); nav(`/app/orcamentos/novo?opp=${saved.id}`) }
  const remove = async () => { await supabase.from('opportunities').delete().eq('id', o!.id); refresh(); toast('Negociação excluída.'); onDone() }
  const wa = waLink(f.phone, `Olá, ${f.contact_name || ''}!`)

  return (
    <form className="stack" onSubmit={save}>
      <h2>{o ? o.title : 'Nova negociação'}</h2>
      <div className="form-grid">
        <label className="field full">Cliente ou empresa<input className="input" value={f.title} onChange={set('title')} required /></label>
        <label className="field">Etapa<select className="input" value={f.stage_id} onChange={set('stage_id')}>{stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        {isOwner && <label className="field">Valor estimado (R$)<input className="input" inputMode="decimal" value={f.value} onChange={set('value')} placeholder="0,00" /></label>}
        <label className="field">Contato<input className="input" value={f.contact_name} onChange={set('contact_name')} /></label>
        <label className="field">WhatsApp<input className="input" inputMode="tel" value={f.phone} onChange={set('phone')} /></label>
        <label className="field">E-mail<input className="input" type="email" value={f.email} onChange={set('email')} /></label>
        <label className="field">Instagram<input className="input" value={f.instagram} onChange={set('instagram')} /></label>
        <label className="field">Origem<select className="input" value={f.source} onChange={set('source')}><option value="">Não informada</option>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="field">Serviço de interesse<input className="input" value={f.service} onChange={set('service')} placeholder="Ex.: pacote de 4 reels, casamento" /></label>
        <label className="field">Próximo passo<input className="input" value={f.next_step} onChange={set('next_step')} placeholder="Ex.: Ligar, enviar proposta" /></label>
        <label className="field">Data do próximo passo<input className="input" type="date" value={f.next_on} onChange={set('next_on')} /></label>
        {stage?.kind === 'perdida' && <label className="field full">Motivo da perda<input className="input" value={f.lost_reason} onChange={set('lost_reason')} /></label>}
        <label className="field full">Anotações<textarea className="input" value={f.notes} onChange={set('notes')} /></label>
      </div>
      <div className="row wrap">
        <button className="btn primary">Salvar</button>
        {wa && <a className="btn" href={wa} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a>}
        {isOwner && <button type="button" className="btn" onClick={toProposal}>Criar orçamento</button>}
        {!o?.client_id && <button type="button" className="btn" onClick={toClient}>Virar cliente</button>}
        {o && !del && <button type="button" className="btn danger" onClick={() => setDel(true)}>Excluir</button>}
        {del && <><span className="small">Excluir esta negociação?</span><button type="button" className="btn danger" onClick={remove}>Sim, excluir</button></>}
      </div>
    </form>
  )
}
