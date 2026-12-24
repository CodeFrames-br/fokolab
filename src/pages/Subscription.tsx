import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ANNUAL_PER_MONTH, ANNUAL_SAVING, PLAN, SEAT, clampExtras, periodTotal, reais, type Period } from '../config/commercial'
import { billing, type BillingType } from '../lib/billing'
import { useSession } from '../lib/session'
import { trialDaysLeft } from '../lib/domain'
import { ddmm } from '../lib/format'
import { track } from '../lib/track'
import { PageHead, Skeleton } from '../components/ui'

const PAY: { id: BillingType; label: string }[] = [
  { id: 'UNDEFINED', label: 'Escolher na página do Asaas' },
  { id: 'CREDIT_CARD', label: 'Cartão de crédito' },
  { id: 'PIX', label: 'Pix' },
  { id: 'BOLETO', label: 'Boleto' },
]
const STATUS: Record<string, string> = { pending: 'Aguardando pagamento', active: 'Ativa', overdue: 'Pagamento atrasado', canceled: 'Cancelada', inactive: 'Inativa' }
type Sub = { status: string; cycle: string; value_cents: number; extras: number; next_due_date: string | null }
type Pay = { asaas_payment_id: string; value_cents: number; status: string; due_date: string | null; payment_date: string | null; invoice_url: string | null }

export default function Subscription() {
  const { org, isOwner, members } = useSession()
  const staff = members.filter((m) => m.role !== 'admin' && m.status === 'active').length
  const [period, setPeriod] = useState<Period>('anual')
  const [extras, setExtras] = useState(clampExtras(staff))
  const [pay, setPay] = useState<BillingType>('UNDEFINED')
  const [doc, setDoc] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const status = useQuery({ queryKey: ['billing_status', org?.id], enabled: !!org && isOwner, retry: false, queryFn: () => billing.status() })
  const days = trialDaysLeft(org)
  const digits = doc.replace(/\D/g, '')
  const sub = status.data?.subscription as Sub | null | undefined
  const payments = (status.data?.payments ?? []) as Pay[]
  const open = sub && ['pending', 'active', 'overdue'].includes(sub.status)

  const go = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    if (digits.length !== 11 && digits.length !== 14) { setErr('Digite um CPF (11 números) ou CNPJ (14 números).'); return }
    setBusy(true); track('checkout_started', { periodo: period, extras })
    try {
      const r = await billing.checkout(period, extras, pay, digits)
      if (r.paymentUrl) window.location.href = r.paymentUrl
      else setErr('A assinatura foi criada, mas o link de pagamento não voltou. Atualize a página em instantes.')
    } catch (x) {
      setErr((x as Error).message || 'Não foi possível abrir o pagamento agora.')
    } finally { setBusy(false) }
  }

  if (!isOwner) return <><PageHead title="Assinatura" /><p className="muted">Só o responsável pelo estúdio pode assinar ou alterar o plano.</p></>
  return (
    <>
      <PageHead title="Assinatura" sub={days !== null ? (days > 0 ? `Você está no teste grátis: faltam ${days} dias.` : 'Seu teste grátis terminou.') : 'Plano fokolab, tudo incluído.'} />
      {status.isLoading ? <Skeleton /> : open ? (
        <div className="card stack" style={{ maxWidth: 640 }}>
          <h3 style={{ margin: 0 }}>Assinatura {sub!.cycle === 'YEARLY' ? 'anual' : 'mensal'} · {STATUS[sub!.status] ?? sub!.status}</h3>
          <p className="muted" style={{ margin: 0 }}>{reais(sub!.value_cents)}{sub!.cycle === 'YEARLY' ? '/ano' : '/mês'}{sub!.extras ? ` · ${sub!.extras} acesso(s) de equipe` : ''}{sub!.next_due_date ? ` · próximo vencimento ${ddmm(sub!.next_due_date)}` : ''}</p>
          {payments.length > 0 && (
            <div className="group">
              {payments.map((p) => (
                <div className="item" key={p.asaas_payment_id}>
                  <span className="grow">{reais(p.value_cents)}<span className="sub" style={{ display: 'block' }}>{p.payment_date ? `Pago em ${ddmm(p.payment_date)}` : p.due_date ? `Vence ${ddmm(p.due_date)}` : ''} · {p.status}</span></span>
                  {p.invoice_url && !p.payment_date && <a className="btn sm primary" href={p.invoice_url}>Pagar</a>}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <form className="stack" style={{ maxWidth: 640, gap: 20 }} onSubmit={go}>
          <div className="sub-plans" role="radiogroup" aria-label="Período">
            <button type="button" role="radio" aria-checked={period === 'mensal'} className="sub-plan" onClick={() => setPeriod('mensal')}>
              <span>Mensal</span><b>{reais(PLAN.monthlyCents)}<small className="muted">/mês</small></b><span>Cancele quando quiser.</span>
            </button>
            <button type="button" role="radio" aria-checked={period === 'anual'} className="sub-plan" onClick={() => setPeriod('anual')}>
              <span>Anual</span><b>{reais(PLAN.annualCents)}<small className="muted">/ano</small></b><span>Equivale a {reais(ANNUAL_PER_MONTH)}/mês. Economia de {reais(ANNUAL_SAVING)}.</span>
            </button>
          </div>
          <div className="card form-grid">
            <label className="field">Acessos de equipe
              <select className="input" value={extras} onChange={(e) => setExtras(clampExtras(e.target.value))}>
                {Array.from({ length: SEAT.max + 1 }, (_, n) => <option key={n} value={n}>{n === 0 ? 'Só eu' : `${n} · +${reais(n * SEAT.priceCents)}/mês`}</option>)}
              </select>
            </label>
            <label className="field">Forma de pagamento
              <select className="input" value={pay} onChange={(e) => setPay(e.target.value as BillingType)}>{PAY.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
            </label>
            <label className="field full">CPF ou CNPJ de quem paga
              <input className="input" inputMode="numeric" value={doc} onChange={(e) => setDoc(e.target.value)} placeholder="Somente números" required />
            </label>
            <div className="full row" style={{ justifyContent: 'space-between', borderTop: '.5px solid var(--sep)', paddingTop: 16 }}>
              <span className="muted">Total</span><b style={{ fontSize: 24 }}>{reais(periodTotal(period, extras))}{period === 'anual' ? '/ano' : '/mês'}</b>
            </div>
          </div>
          {err && <p className="error" role="alert" style={{ margin: 0 }}>{err}</p>}
          <button className="btn primary lg" disabled={busy}>{busy ? 'Abrindo o pagamento…' : 'Ir para o pagamento'}</button>
          <p className="small muted" style={{ margin: 0 }}>O pagamento é feito na página segura do Asaas. O fokolab não recebe nem guarda dados do seu cartão. Assim que o pagamento for confirmado, o acesso é liberado automaticamente.</p>
        </form>
      )}
    </>
  )
}
