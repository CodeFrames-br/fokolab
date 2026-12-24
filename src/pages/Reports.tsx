import { useMemo, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/session'
import { useEvents, useProjects, useTable } from '../lib/data'
import { brl, fromIso, iso, today } from '../lib/format'
import { Empty, PageHead, Seg, Skeleton } from '../components/ui'
import type { Post } from './ContentCalendar'

type Rec = { client_name: string; amount_cents: number; due_on: string; paid_on: string | null }
type Exp = { category: string; amount_cents: number; due_on: string; paid_on: string | null }
type Opp = { id: string; stage_id: string; source: string | null; created_at: string; updated_at: string }
type Stage = { id: string; kind: 'aberta' | 'ganha' | 'perdida' }
type Prop = { id: string; status: string; created_at: string; accepted_at: string | null; updated_at: string; discount_cents: number }
type Edit = { status: string; updated_at: string }
type Deliv = { status: string; delivered_at: string | null; responded_at: string | null }
type Range = 'mes' | '3m' | 'ano' | '12m'

const RANGES: { id: Range; label: string }[] = [{ id: 'mes', label: 'Este mês' }, { id: '3m', label: 'Últimos 3 meses' }, { id: 'ano', label: 'Este ano' }, { id: '12m', label: 'Últimos 12 meses' }]
function rangeOf(r: Range): [string, string, number] {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth()
  const end = iso(new Date(y, m + 1, 0))
  if (r === 'mes') return [iso(new Date(y, m, 1)), end, 6]
  if (r === '3m') return [iso(new Date(y, m - 2, 1)), end, 3]
  if (r === 'ano') return [iso(new Date(y, 0, 1)), end, m + 1]
  return [iso(new Date(y, m - 11, 1)), end, 12]
}
const inR = (d: string | null | undefined, a: string, b: string) => !!d && d.slice(0, 10) >= a && d.slice(0, 10) <= b
const sum = (l: { amount_cents: number }[]) => l.reduce((s, x) => s + x.amount_cents, 0)
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) + '%' : '—')
const group = <T,>(l: T[], key: (x: T) => string, val: (x: T) => number) => {
  const m: Record<string, number> = {}
  l.forEach((x) => { const k = key(x) || 'Sem informação'; m[k] = (m[k] ?? 0) + val(x) })
  return Object.entries(m).sort((a, b) => b[1] - a[1])
}

function Bars({ rows, money, max = 8 }: { rows: [string, number][]; money?: boolean; max?: number }) {
  const top = Math.max(1, ...rows.map((r) => r[1]))
  if (!rows.length) return <p className="small muted" style={{ margin: 0 }}>Sem dados no período.</p>
  return (
    <div className="hbars">
      {rows.slice(0, max).map(([k, v]) => (
        <div key={k}><span className="k">{k}</span><span className="bar"><i style={{ width: `${(v / top) * 100}%` }} /></span><b>{money ? brl(v) : v}</b></div>
      ))}
    </div>
  )
}

export default function Reports() {
  const { org } = useSession()
  const [range, setRange] = useState<Range>('mes')
  const [a, b, months] = rangeOf(range)
  const recs = useTable<Rec>('receivables', [{ col: 'due_on' }])
  const exps = useTable<Exp>('expenses', [{ col: 'due_on' }])
  const opps = useTable<Opp>('opportunities', [{ col: 'created_at' }])
  const stages = useTable<Stage>('crm_stages', [{ col: 'position' }])
  const props = useTable<Prop>('proposals', [{ col: 'created_at' }])
  const edits = useTable<Edit>('edits', [{ col: 'updated_at' }])
  const delivs = useTable<Deliv>('deliverables', [{ col: 'created_at' }])
  const posts = useTable<Post>('content_posts', [{ col: 'publish_on' }])
  const clients = useTable<{ status: string }>('clients', [{ col: 'name' }])
  const projects = useProjects()
  const events = useEvents()
  const oppValues = useQuery({ queryKey: ['opportunity_private', org?.id], enabled: !!org, queryFn: async () => Object.fromEntries(((await supabase.from('opportunity_private').select('opportunity_id, value_cents').eq('organization_id', org!.id)).data ?? []).map((r) => [r.opportunity_id, (r.value_cents as number) ?? 0])) })
  const propTotals = useQuery({
    queryKey: ['proposal_items_totals_all', org?.id], enabled: !!org,
    queryFn: async () => { const t: Record<string, number> = {}; ((await supabase.from('proposal_items').select('proposal_id, quantity, unit_cents').eq('organization_id', org!.id)).data ?? []).forEach((i) => (t[i.proposal_id] = (t[i.proposal_id] ?? 0) + Math.round(Number(i.quantity) * i.unit_cents))); return t },
  })

  const d = useMemo(() => {
    const R = recs.data ?? [], E = exps.data ?? [], O = opps.data ?? [], S = stages.data ?? [], P = props.data ?? []
    const kind = (o: Opp) => S.find((s) => s.id === o.stage_id)?.kind ?? 'aberta'
    const received = R.filter((r) => inR(r.paid_on, a, b)), paid = E.filter((e) => inR(e.paid_on, a, b))
    const won = O.filter((o) => kind(o) === 'ganha' && inR(o.updated_at, a, b)), lost = O.filter((o) => kind(o) === 'perdida' && inR(o.updated_at, a, b))
    const sentProps = P.filter((p) => p.status !== 'rascunho' && inR(p.created_at, a, b))
    const approved = P.filter((p) => p.status === 'aprovado' && inR(p.accepted_at ?? p.updated_at, a, b))
    const propValue = (p: Prop) => Math.max(0, (propTotals.data?.[p.id] ?? 0) - p.discount_cents)
    const end = fromIso(b)
    const monthly = Array.from({ length: months }, (_, i) => {
      const k = iso(new Date(end.getFullYear(), end.getMonth() - (months - 1 - i), 1)).slice(0, 7)
      return { k, r: sum(R.filter((x) => x.paid_on?.slice(0, 7) === k)), e: sum(E.filter((x) => x.paid_on?.slice(0, 7) === k)) }
    })
    return {
      received: sum(received), paid: sum(paid),
      toReceive: sum(R.filter((r) => !r.paid_on && inR(r.due_on, a, b))),
      late: sum(R.filter((r) => !r.paid_on && r.due_on < today())),
      byClient: group(received, (r) => r.client_name, (r) => r.amount_cents),
      byCat: group(paid, (e) => e.category, (e) => e.amount_cents),
      monthly,
      newOpps: O.filter((o) => inR(o.created_at, a, b)).length, won: won.length, lost: lost.length,
      openValue: O.filter((o) => kind(o) === 'aberta').reduce((s, o) => s + (oppValues.data?.[o.id] ?? 0), 0),
      openCount: O.filter((o) => kind(o) === 'aberta').length,
      sources: group(O.filter((o) => inR(o.created_at, a, b)), (o) => o.source ?? '', () => 1),
      sentProps: sentProps.length, approved: approved.length, approvedValue: approved.reduce((s, p) => s + propValue(p), 0),
    }
  }, [recs.data, exps.data, opps.data, stages.data, props.data, oppValues.data, propTotals.data, a, b, months])

  const prod = useMemo(() => {
    const PJ = projects.data ?? [], EV = events.data ?? [], ED = edits.data ?? [], DL = delivs.data ?? [], PS = posts.data ?? []
    return {
      newProjects: PJ.filter((p) => inR((p as unknown as { created_at: string }).created_at, a, b)).length,
      byStatus: group(PJ.filter((p) => p.status !== 'Entregue'), (p) => p.status ?? '', () => 1),
      events: group(EV.filter((e) => inR(e.starts_on, a, b)), (e) => e.type, () => 1),
      editsDone: ED.filter((e) => e.status === 'Pronto' && inR(e.updated_at, a, b)).length,
      delivered: DL.filter((x) => inR(x.delivered_at, a, b)).length,
      approvedByClient: DL.filter((x) => (x.status === 'Aprovado' || x.status === 'Entregue') && inR(x.responded_at, a, b)).length,
      published: PS.filter((p) => p.status === 'Publicado' && inR(p.publish_on, a, b)).length,
      planned: PS.filter((p) => inR(p.publish_on, a, b)).length,
      byFormat: group(PS.filter((p) => inR(p.publish_on, a, b)), (p) => p.format, () => 1),
      activeClients: (clients.data ?? []).filter((c) => c.status === 'ativo').length,
    }
  }, [projects.data, events.data, edits.data, delivs.data, posts.data, clients.data, a, b])

  const loading = recs.isLoading || exps.isLoading || opps.isLoading || projects.isLoading
  const top = Math.max(1, ...d.monthly.flatMap((m) => [m.r, m.e]))
  const label = RANGES.find((r) => r.id === range)!.label.toLowerCase()
  return (
    <>
      <PageHead title="Relatórios" sub="Como o negócio está, em números. Visível só para o dono." />
      <div style={{ marginBottom: 20 }}><Seg label="Período" value={range} onChange={setRange} options={RANGES} /></div>
      {loading ? <Skeleton h={120} n={3} /> : (
        <div className="reports">
          <div className="group-title">Financeiro</div>
          <div className="stats">
            <div className="card stat"><div className="n">{brl(d.received)}</div><div className="l">Recebido · {label}</div></div>
            <div className="card stat"><div className="n">{brl(d.paid)}</div><div className="l">Despesas pagas</div></div>
            <div className="card stat"><div className="n" style={{ color: d.received - d.paid < 0 ? 'var(--bad)' : undefined }}>{brl(d.received - d.paid)}</div><div className="l">Resultado · margem {pct(d.received - d.paid, d.received)}</div></div>
            <div className="card stat"><div className="n">{brl(d.toReceive)}</div><div className="l">A receber no período{d.late ? ` · ${brl(d.late)} em atraso` : ''}</div></div>
          </div>
          <div className="rep-grid">
            <div className="card">
              <h3 className="rep-h">Recebido e despesas por mês</h3>
              <div className="fin-chart" style={{ gridTemplateColumns: `repeat(${d.monthly.length}, 1fr)` }} role="img" aria-label="Recebido e despesas por mês">
                {d.monthly.map((m) => (
                  <div key={m.k}>
                    <u><i style={{ height: `${(m.r / top) * 100}%` }} title={`Recebido ${brl(m.r)}`} /><i className="out" style={{ height: `${(m.e / top) * 100}%` }} title={`Despesas ${brl(m.e)}`} /></u>
                    <span className="small muted">{fromIso(m.k + '-01').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>
                  </div>
                ))}
              </div>
              <div className="row small muted" style={{ gap: 16, marginTop: 12 }}><span><i className="dot" />Recebido</span><span><i className="dot out" />Despesas</span></div>
            </div>
            <div className="card"><h3 className="rep-h">Receita por cliente</h3><Bars rows={d.byClient} money /></div>
            <div className="card"><h3 className="rep-h">Despesas por categoria</h3><Bars rows={d.byCat} money /></div>
          </div>

          <div className="group-title">Comercial</div>
          <div className="stats">
            <div className="card stat"><div className="n">{d.newOpps}</div><div className="l">Novas negociações</div></div>
            <div className="card stat"><div className="n">{d.won}</div><div className="l">Fechadas · conversão {pct(d.won, d.won + d.lost)}</div></div>
            <div className="card stat"><div className="n">{brl(d.openValue)}</div><div className="l">Em negociação ({d.openCount})</div></div>
            <div className="card stat"><div className="n">{d.approved} de {d.sentProps}</div><div className="l">Orçamentos aprovados · {brl(d.approvedValue)}</div></div>
          </div>
          <div className="rep-grid two">
            <div className="card"><h3 className="rep-h">De onde vêm os contatos</h3><Bars rows={d.sources} /></div>
            <div className="card"><h3 className="rep-h">Projetos em andamento por etapa</h3><Bars rows={prod.byStatus} /></div>
          </div>

          <div className="group-title">Produção e conteúdo</div>
          <div className="stats">
            <div className="card stat"><div className="n">{prod.newProjects}</div><div className="l">Projetos criados</div></div>
            <div className="card stat"><div className="n">{prod.editsDone}</div><div className="l">Edições concluídas</div></div>
            <div className="card stat"><div className="n">{prod.delivered}</div><div className="l">Entregas · {prod.approvedByClient} aprovadas pelo cliente</div></div>
            <div className="card stat"><div className="n">{prod.published} de {prod.planned}</div><div className="l">Conteúdos publicados</div></div>
          </div>
          <div className="rep-grid two">
            <div className="card"><h3 className="rep-h">Agenda no período</h3><Bars rows={prod.events} /></div>
            <div className="card"><h3 className="rep-h">Conteúdos por formato</h3><Bars rows={prod.byFormat} /></div>
          </div>
          <p className="small faint" style={{ marginTop: 16 }}>{prod.activeClients} clientes ativos. Fechadas e perdidas contam pela data em que a negociação mudou de etapa.</p>
        </div>
      )}
      {!loading && !d.received && !d.newOpps && !prod.newProjects && <Empty icon={<BarChart3 />} title="Ainda há pouco para mostrar" text="Os relatórios se completam conforme você usa o CRM, os projetos e o Financeiro." />}
    </>
  )
}
