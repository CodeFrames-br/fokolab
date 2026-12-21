import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus, Link2, MessageCircle, Check, Copy, Wallet } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import QRCode from 'qrcode'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/session'
import { useTable } from '../lib/data'
import { brl, ddmm, today, toCents, fromIso, iso } from '../lib/format'
import { pixPayload } from '../lib/pix'
import { useToast } from '../lib/toast'
import { Empty, PageHead, Seg, Sheet, Skeleton } from '../components/ui'
import { copy, publicUrl, PublicShell } from './Proposals'
import { waLink, type Client } from './Clients'

type Rec = { id: string; description: string; client_id: string | null; client_name: string; contract_id: string | null; proposal_id: string | null; amount_cents: number; due_on: string; paid_on: string | null; method: string | null; notes: string | null; public_token: string }
type Exp = { id: string; description: string; category: string; amount_cents: number; due_on: string; paid_on: string | null; recurring: boolean }
const CATS = ['Equipamento', 'Software e assinaturas', 'Equipe e freelas', 'Transporte', 'Marketing', 'Impostos', 'Aluguel e contas', 'Outros']
const METHODS = ['Pix', 'Cartão', 'Boleto', 'Dinheiro', 'Transferência']
const monthLabel = (ym: string) => { const t = fromIso(ym + '-01').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1) }
const shift = (ym: string, n: number) => { const d = fromIso(ym + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7) }

export default function Finance() {
  const [sp, setSp] = useSearchParams()
  const recs = useTable<Rec>('receivables', [{ col: 'due_on' }])
  const exps = useTable<Exp>('expenses', [{ col: 'due_on' }])
  const qc = useQueryClient()
  const toast = useToast()
  const [ym, setYm] = useState(today().slice(0, 7))
  const [tab, setTab] = useState<'resumo' | 'receber' | 'despesas' | 'pix'>('resumo')
  const [openR, setOpenR] = useState<Rec | 'new' | null>(null)
  const [openE, setOpenE] = useState<Exp | 'new' | null>(null)
  const [prefill, setPrefill] = useState<Partial<Rec> | null>(null)
  const td = today()

  useEffect(() => {
    if (sp.get('novo') === 'receber') {
      setPrefill({ amount_cents: Number(sp.get('valor')) || 0, description: sp.get('desc') ?? '', client_name: sp.get('cliente') ?? '', proposal_id: sp.get('proposta') })
      setTab('receber'); setOpenR('new'); setSp({}, { replace: true })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const inMonth = <T extends { due_on: string; paid_on: string | null }>(l: T[] = []) => l.filter((x) => (x.paid_on ?? x.due_on).slice(0, 7) === ym)
  const m = useMemo(() => {
    const r = inMonth(recs.data), e = inMonth(exps.data)
    const sum = (l: { amount_cents: number }[]) => l.reduce((s, x) => s + x.amount_cents, 0)
    const received = sum(r.filter((x) => x.paid_on)), toReceive = sum(r.filter((x) => !x.paid_on))
    const paid = sum(e.filter((x) => x.paid_on)), toPay = sum(e.filter((x) => !x.paid_on))
    const overdue = (recs.data ?? []).filter((x) => !x.paid_on && x.due_on < td)
    return { r, e, received, toReceive, paid, toPay, result: received - paid, forecast: received + toReceive - paid - toPay, overdue }
  }, [recs.data, exps.data, ym]) // eslint-disable-line react-hooks/exhaustive-deps

  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => shift(ym, i - 5)).map((k) => {
    const r = (recs.data ?? []).filter((x) => x.paid_on?.slice(0, 7) === k).reduce((s, x) => s + x.amount_cents, 0)
    const e = (exps.data ?? []).filter((x) => x.paid_on?.slice(0, 7) === k).reduce((s, x) => s + x.amount_cents, 0)
    return { k, r, e }
  }), [recs.data, exps.data, ym])
  const max = Math.max(1, ...months.flatMap((x) => [x.r, x.e]))

  const markPaid = async (t: 'receivables' | 'expenses', id: string, paid: boolean) => {
    await supabase.from(t).update(paid ? { paid_on: td, ...(t === 'receivables' ? { method: 'Pix' } : {}) } : { paid_on: null }).eq('id', id)
    qc.invalidateQueries({ queryKey: [t] }); toast(paid ? 'Marcado como pago.' : 'Pagamento desfeito.')
  }

  const loading = recs.isLoading || exps.isLoading
  return (
    <>
      <PageHead title="Financeiro" sub="Visível só para o dono do estúdio."
        action={<div className="row" style={{ gap: 8 }}>
          <button className="btn" onClick={() => setOpenE('new')}><Plus />Despesa</button>
          <button className="btn primary" onClick={() => { setPrefill(null); setOpenR('new') }}><Plus />Cobrança</button>
        </div>} />
      <div className="row wrap" style={{ justifyContent: 'space-between', marginBottom: 16, gap: 12 }}>
        <Seg label="Seção" value={tab} onChange={setTab} options={[{ id: 'resumo', label: 'Resumo' }, { id: 'receber', label: 'A receber' }, { id: 'despesas', label: 'Despesas' }, { id: 'pix', label: 'Pix' }]} />
        {tab !== 'pix' && <div className="row" style={{ gap: 4 }}>
          <button className="btn icon plain" aria-label="Mês anterior" onClick={() => setYm(shift(ym, -1))}><ChevronLeft /></button>
          <b style={{ minWidth: 150, textAlign: 'center' }}>{monthLabel(ym)}</b>
          <button className="btn icon plain" aria-label="Próximo mês" onClick={() => setYm(shift(ym, 1))}><ChevronRight /></button>
        </div>}
      </div>

      {loading ? <Skeleton h={90} n={3} /> : tab === 'resumo' ? (
        <>
          <div className="stats">
            <div className="card stat"><div className="n">{brl(m.received)}</div><div className="l">Recebido</div></div>
            <div className="card stat"><div className="n">{brl(m.toReceive)}</div><div className="l">A receber</div></div>
            <div className="card stat"><div className="n">{brl(m.paid + m.toPay)}</div><div className="l">Despesas{m.toPay ? ` · ${brl(m.toPay)} a pagar` : ''}</div></div>
            <div className="card stat"><div className="n" style={{ color: m.result < 0 ? 'var(--bad)' : undefined }}>{brl(m.result)}</div><div className="l">Resultado do mês · previsto {brl(m.forecast)}</div></div>
          </div>
          {m.overdue.length > 0 && <>
            <div className="group-title" style={{ color: 'var(--bad)' }}>Atrasados ({m.overdue.length})</div>
            <div className="group">{m.overdue.map((r) => <RecRow key={r.id} r={r} onOpen={() => setOpenR(r)} onPaid={(p) => markPaid('receivables', r.id, p)} />)}</div>
          </>}
          <div className="group-title">Últimos 6 meses (pago)</div>
          <div className="card">
            <div className="fin-chart" role="img" aria-label="Recebido e despesas pagas nos últimos 6 meses">
              {months.map((x) => (
                <div key={x.k}>
                  <u><i style={{ height: `${(x.r / max) * 100}%` }} title={`Recebido ${brl(x.r)}`} /><i className="out" style={{ height: `${(x.e / max) * 100}%` }} title={`Despesas ${brl(x.e)}`} /></u>
                  <span className="small muted">{fromIso(x.k + '-01').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>
                </div>
              ))}
            </div>
            <div className="row small muted" style={{ gap: 16, marginTop: 12 }}><span><i className="dot" />Recebido</span><span><i className="dot out" />Despesas</span></div>
          </div>
        </>
      ) : tab === 'receber' ? (
        <div className="group">
          {m.r.length ? m.r.map((r) => <RecRow key={r.id} r={r} onOpen={() => setOpenR(r)} onPaid={(p) => markPaid('receivables', r.id, p)} />)
            : <Empty icon={<Wallet />} title="Nada neste mês" text="Cobranças de contratos e orçamentos aparecem aqui." />}
        </div>
      ) : tab === 'despesas' ? (
        <div className="group">
          {m.e.length ? m.e.map((e) => (
            <div className="item link" key={e.id} onClick={() => setOpenE(e)}>
              <span className="grow">{e.description}<span className="sub" style={{ display: 'block' }}>{e.category} · vence {ddmm(e.due_on)}{e.recurring ? ' · mensal' : ''}</span></span>
              <b>{brl(e.amount_cents)}</b>
              <button className={'btn small' + (e.paid_on ? ' plain' : '')} onClick={(ev) => { ev.stopPropagation(); markPaid('expenses', e.id, !e.paid_on) }}>{e.paid_on ? <><Check />Pago</> : 'Pagar'}</button>
            </div>
          )) : <Empty icon={<Wallet />} title="Nenhuma despesa neste mês" />}
        </div>
      ) : <PixSettings />}

      <Sheet open={!!openR} onClose={() => setOpenR(null)} label="Cobrança">
        {openR && <RecForm r={openR === 'new' ? null : openR} prefill={prefill} onDone={() => setOpenR(null)} />}
      </Sheet>
      <Sheet open={!!openE} onClose={() => setOpenE(null)} label="Despesa">
        {openE && <ExpForm e={openE === 'new' ? null : openE} onDone={() => setOpenE(null)} />}
      </Sheet>
    </>
  )
}

function RecRow({ r, onOpen, onPaid }: { r: Rec; onOpen: () => void; onPaid: (paid: boolean) => void }) {
  const late = !r.paid_on && r.due_on < today()
  return (
    <div className="item link" onClick={onOpen}>
      <span className="grow">{r.description}<span className="sub" style={{ display: 'block', color: late ? 'var(--bad)' : undefined }}>{[r.client_name, r.paid_on ? `pago ${ddmm(r.paid_on)}${r.method ? ' · ' + r.method : ''}` : `vence ${ddmm(r.due_on)}`].filter(Boolean).join(' · ')}</span></span>
      <b>{brl(r.amount_cents)}</b>
      <button className={'btn small' + (r.paid_on ? ' plain' : '')} onClick={(e) => { e.stopPropagation(); onPaid(!r.paid_on) }}>{r.paid_on ? <><Check />Recebido</> : 'Recebi'}</button>
    </div>
  )
}

function RecForm({ r, prefill, onDone }: { r: Rec | null; prefill: Partial<Rec> | null; onDone: () => void }) {
  const { org } = useSession()
  const qc = useQueryClient()
  const toast = useToast()
  const clients = useTable<Client>('clients', [{ col: 'name' }])
  const src = r ?? prefill ?? {}
  const [f, setF] = useState({ description: src.description ?? '', client_id: src.client_id ?? '', client_name: src.client_name ?? '', amount: src.amount_cents ? String(src.amount_cents / 100).replace('.', ',') : '', due_on: src.due_on ?? today(), paid_on: src.paid_on ?? '', method: src.method ?? '', notes: src.notes ?? '' })
  const [del, setDel] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const save = async (ev?: FormEvent) => {
    ev?.preventDefault()
    if (!f.description.trim() || toCents(f.amount) <= 0) { toast('Preencha a descrição e o valor.'); return null }
    const v = { description: f.description.trim(), client_id: f.client_id || null, client_name: f.client_name, amount_cents: toCents(f.amount), due_on: f.due_on, paid_on: f.paid_on || null, method: f.method || null, notes: f.notes || null }
    const q = r ? await supabase.from('receivables').update(v).eq('id', r.id).select().single() : await supabase.from('receivables').insert({ ...v, organization_id: org!.id, proposal_id: prefill?.proposal_id ?? null }).select().single()
    if (q.error) { toast('Não foi possível salvar.'); return null }
    qc.invalidateQueries({ queryKey: ['receivables'] })
    return q.data as Rec
  }
  const client = clients.data?.find((c) => c.id === f.client_id)
  const link = r ? publicUrl(`/pagar/${r.public_token}`) : ''
  const wa = r ? waLink(client?.whatsapp ?? client?.phone, `Olá! Segue o link para pagamento via Pix de "${r.description}" (${brl(r.amount_cents)}): ${link}`) : null
  const remove = async () => { await supabase.from('receivables').delete().eq('id', r!.id); qc.invalidateQueries({ queryKey: ['receivables'] }); onDone() }
  return (
    <form className="stack" onSubmit={async (e) => { if (await save(e)) { toast('Cobrança salva.'); onDone() } }}>
      <h2>{r ? 'Cobrança' : 'Nova cobrança'}</h2>
      <div className="form-grid">
        <label className="field full">Descrição<input className="input" value={f.description} onChange={set('description')} placeholder="Ex.: Social media · dezembro" required /></label>
        <label className="field">Cliente<select className="input" value={f.client_id} onChange={(e) => { const c = clients.data?.find((x) => x.id === e.target.value); setF({ ...f, client_id: e.target.value, client_name: c?.name ?? f.client_name }) }}><option value="">Não cadastrado</option>{(clients.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="field">Nome do cliente<input className="input" value={f.client_name} onChange={set('client_name')} /></label>
        <label className="field">Valor (R$)<input className="input" inputMode="decimal" value={f.amount} onChange={set('amount')} placeholder="0,00" required /></label>
        <label className="field">Vencimento<input className="input" type="date" value={f.due_on} onChange={set('due_on')} required /></label>
        <label className="field">Pago em<input className="input" type="date" value={f.paid_on} onChange={set('paid_on')} /></label>
        <label className="field">Forma<select className="input" value={f.method} onChange={set('method')}><option value="">—</option>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label className="field full">Observações<textarea className="input" value={f.notes} onChange={set('notes')} /></label>
      </div>
      <div className="row wrap">
        <button className="btn primary">Salvar</button>
        {r && !r.paid_on && <button type="button" className="btn" onClick={() => copy(link, toast, 'Link de pagamento copiado.')}><Link2 />Link de pagamento</button>}
        {r && !r.paid_on && wa && <a className="btn" href={wa} target="_blank" rel="noreferrer"><MessageCircle />Cobrar no WhatsApp</a>}
        {r && !del && <button type="button" className="btn danger" onClick={() => setDel(true)}>Excluir</button>}
        {del && <><span className="small">Excluir esta cobrança?</span><button type="button" className="btn danger" onClick={remove}>Sim, excluir</button></>}
      </div>
    </form>
  )
}

function ExpForm({ e, onDone }: { e: Exp | null; onDone: () => void }) {
  const { org } = useSession()
  const qc = useQueryClient()
  const toast = useToast()
  const [f, setF] = useState({ description: e?.description ?? '', category: e?.category ?? 'Outros', amount: e ? String(e.amount_cents / 100).replace('.', ',') : '', due_on: e?.due_on ?? today(), paid_on: e?.paid_on ?? '', recurring: e?.recurring ?? false, repeat: '1' })
  const [del, setDel] = useState(false)
  const set = (k: keyof typeof f) => (x: { target: { value: string } }) => setF({ ...f, [k]: x.target.value })
  const save = async (ev: FormEvent) => {
    ev.preventDefault()
    if (toCents(f.amount) <= 0) { toast('Informe o valor.'); return }
    const base = { description: f.description.trim(), category: f.category, amount_cents: toCents(f.amount), due_on: f.due_on, paid_on: f.paid_on || null, recurring: f.recurring }
    let error
    if (e) ({ error } = await supabase.from('expenses').update(base).eq('id', e.id))
    else {
      const n = f.recurring ? Math.max(1, Math.min(24, parseInt(f.repeat) || 1)) : 1
      const rows = Array.from({ length: n }, (_, i) => { const d = fromIso(f.due_on); d.setMonth(d.getMonth() + i); return { ...base, organization_id: org!.id, due_on: iso(d), paid_on: i === 0 ? base.paid_on : null } })
      ;({ error } = await supabase.from('expenses').insert(rows))
    }
    if (error) { toast('Não foi possível salvar.'); return }
    qc.invalidateQueries({ queryKey: ['expenses'] }); toast('Despesa salva.'); onDone()
  }
  const remove = async () => { await supabase.from('expenses').delete().eq('id', e!.id); qc.invalidateQueries({ queryKey: ['expenses'] }); onDone() }
  return (
    <form className="stack" onSubmit={save}>
      <h2>{e ? 'Despesa' : 'Nova despesa'}</h2>
      <div className="form-grid">
        <label className="field full">Descrição<input className="input" value={f.description} onChange={set('description')} placeholder="Ex.: Adobe, freela de edição, combustível" required /></label>
        <label className="field">Categoria<select className="input" value={f.category} onChange={set('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="field">Valor (R$)<input className="input" inputMode="decimal" value={f.amount} onChange={set('amount')} placeholder="0,00" required /></label>
        <label className="field">Vencimento<input className="input" type="date" value={f.due_on} onChange={set('due_on')} required /></label>
        <label className="field">Pago em<input className="input" type="date" value={f.paid_on} onChange={set('paid_on')} /></label>
        <label className="row small full" style={{ gap: 8 }}><input type="checkbox" checked={f.recurring} onChange={(x) => setF({ ...f, recurring: x.target.checked })} />Despesa fixa mensal</label>
        {f.recurring && !e && <label className="field">Repetir por quantos meses<input className="input" type="number" min={1} max={24} value={f.repeat} onChange={set('repeat')} /></label>}
      </div>
      <div className="row wrap">
        <button className="btn primary">Salvar</button>
        {e && !del && <button type="button" className="btn danger" onClick={() => setDel(true)}>Excluir</button>}
        {del && <><span className="small">Excluir?</span><button type="button" className="btn danger" onClick={remove}>Sim, excluir</button></>}
      </div>
    </form>
  )
}

function PixSettings() {
  const { org } = useSession()
  const toast = useToast()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['payment_settings', org?.id], enabled: !!org, queryFn: async () => (await supabase.from('payment_settings').select('*').eq('organization_id', org!.id).maybeSingle()).data })
  const [f, setF] = useState({ pix_key: '', receiver_name: '', receiver_city: '' })
  useEffect(() => { if (q.data) setF({ pix_key: q.data.pix_key ?? '', receiver_name: q.data.receiver_name ?? '', receiver_city: q.data.receiver_city ?? '' }) }, [q.data])
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const save = async (e: FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('payment_settings').upsert({ organization_id: org!.id, ...f })
    if (error) { toast('Não foi possível salvar.'); return }
    qc.invalidateQueries({ queryKey: ['payment_settings'] }); toast('Dados do Pix salvos.')
  }
  if (q.isLoading) return <Skeleton />
  return (
    <form className="card stack" style={{ maxWidth: 620 }} onSubmit={save}>
      <h3 style={{ margin: 0 }}>Recebimento por Pix</h3>
      <p className="small muted" style={{ margin: 0 }}>Esses dados geram o QR Code e o Pix copia e cola nas páginas de pagamento. O dinheiro cai direto na sua conta; confirme o recebimento marcando "Recebi".</p>
      <label className="field">Chave Pix<input className="input" value={f.pix_key} onChange={set('pix_key')} placeholder="CNPJ, e-mail, telefone (+55…) ou chave aleatória" required /></label>
      <div className="form-grid">
        <label className="field">Nome do recebedor<input className="input" value={f.receiver_name} onChange={set('receiver_name')} required maxLength={25} /></label>
        <label className="field">Cidade<input className="input" value={f.receiver_city} onChange={set('receiver_city')} required maxLength={15} /></label>
      </div>
      <button className="btn primary" style={{ alignSelf: 'flex-start' }}>Salvar</button>
    </form>
  )
}

/** Página pública de pagamento via Pix */
export function PublicCharge() {
  const { token } = useParams()
  const toast = useToast()
  const [d, setD] = useState<null | false | { description: string; client_name: string; amount_cents: number; due_on: string; paid_on: string | null; studio: string; pix_key: string | null; receiver_name: string | null; receiver_city: string | null }>(null)
  const [qr, setQr] = useState('')
  useEffect(() => { supabase.rpc('public_charge', { p_token: token }).then(({ data }) => setD(data ?? false)) }, [token])
  const code = d && d.pix_key ? pixPayload({ key: d.pix_key, name: d.receiver_name ?? d.studio, city: d.receiver_city ?? '', amountCents: d.amount_cents }) : ''
  useEffect(() => { if (code) QRCode.toDataURL(code, { margin: 1, width: 560 }).then(setQr) }, [code])
  if (d === null) return <PublicShell><Skeleton h={200} n={1} /></PublicShell>
  if (d === false) return <PublicShell><Empty title="Cobrança não encontrada" text="Confira o link com quem enviou." /></PublicShell>
  return (
    <PublicShell studio={d.studio}>
      <p className="small muted" style={{ margin: 0 }}>{d.client_name || 'Pagamento'}</p>
      <h1 style={{ margin: '6px 0 4px' }}>{brl(d.amount_cents)}</h1>
      <p className="muted" style={{ marginTop: 0 }}>{d.description} · vence {ddmm(d.due_on)}/{d.due_on.slice(0, 4)}</p>
      {d.paid_on ? <div className="card"><b>Pagamento confirmado em {ddmm(d.paid_on)}.</b><p className="small muted" style={{ marginBottom: 0 }}>Obrigado!</p></div>
        : !code ? <div className="card"><p style={{ margin: 0 }}>O Pix ainda não foi configurado por {d.studio}. Fale com quem enviou este link.</p></div>
        : (
          <div className="card stack" style={{ alignItems: 'center', textAlign: 'center' }}>
            {qr ? <img src={qr} alt="QR Code Pix" width={240} height={240} style={{ borderRadius: 12, background: '#fff', padding: 8 }} /> : <Skeleton h={240} n={1} />}
            <p className="small muted" style={{ margin: 0 }}>Abra o app do seu banco, escolha Pix e leia o QR Code, ou copie o código abaixo.</p>
            <code style={{ wordBreak: 'break-all', fontSize: 12, background: 'var(--fill-2)', padding: 12, borderRadius: 10, maxWidth: '100%' }}>{code}</code>
            <button className="btn primary" onClick={() => copy(code, toast, 'Código Pix copiado.')}><Copy />Copiar Pix copia e cola</button>
            <p className="small faint" style={{ margin: 0 }}>Recebedor: {d.receiver_name}</p>
          </div>
        )}
    </PublicShell>
  )
}
