import { useState, type FormEvent } from 'react'
import { Users, Plus, MessageCircle, Search } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/session'
import { useTable } from '../lib/data'
import { useToast } from '../lib/toast'
import { Empty, PageHead, Seg, Sheet, Skeleton } from '../components/ui'

export type Client = { id: string; name: string; contact_name: string | null; phone: string | null; whatsapp: string | null; email: string | null; instagram: string | null; document: string | null; address: string | null; notes: string | null; status: string }
const STATUS = [['ativo', 'Ativo'], ['pontual', 'Pontual'], ['pausado', 'Pausado'], ['encerrado', 'Encerrado']] as const
export const waLink = (n?: string | null, text = '') => {
  const d = (n ?? '').replace(/\D/g, '')
  if (!d) return null
  return `https://wa.me/${d.length <= 11 ? '55' + d : d}${text ? '?text=' + encodeURIComponent(text) : ''}`
}

export function ClientForm({ c, onDone }: { c?: Client | null; onDone: () => void }) {
  const { org } = useSession()
  const qc = useQueryClient()
  const toast = useToast()
  const [f, setF] = useState({ name: c?.name ?? '', contact_name: c?.contact_name ?? '', whatsapp: c?.whatsapp ?? '', email: c?.email ?? '', instagram: c?.instagram ?? '', document: c?.document ?? '', address: c?.address ?? '', notes: c?.notes ?? '', status: c?.status ?? 'ativo' })
  const [del, setDel] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const save = async (e: FormEvent) => {
    e.preventDefault()
    const v = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, typeof x === 'string' && x.trim() === '' && k !== 'name' ? null : x]))
    const r = c ? await supabase.from('clients').update(v).eq('id', c.id) : await supabase.from('clients').insert({ ...v, organization_id: org!.id })
    if (r.error) { toast(/unique|duplicate/i.test(r.error.message) ? 'Já existe um cliente com esse nome.' : 'Não foi possível salvar.'); return }
    toast(c ? 'Cliente atualizado.' : 'Cliente cadastrado.'); qc.invalidateQueries({ queryKey: ['clients'] }); onDone()
  }
  const remove = async () => { await supabase.from('clients').delete().eq('id', c!.id); qc.invalidateQueries({ queryKey: ['clients'] }); toast('Cliente excluído.'); onDone() }
  return (
    <form className="stack" onSubmit={save}>
      <h2>{c ? c.name : 'Novo cliente'}</h2>
      <div className="form-grid">
        <label className="field full">Nome do cliente ou empresa<input className="input" value={f.name} onChange={set('name')} required /></label>
        <label className="field">Pessoa de contato<input className="input" value={f.contact_name} onChange={set('contact_name')} /></label>
        <label className="field">WhatsApp<input className="input" inputMode="tel" value={f.whatsapp} onChange={set('whatsapp')} placeholder="(35) 99999-9999" /></label>
        <label className="field">E-mail<input className="input" type="email" value={f.email} onChange={set('email')} /></label>
        <label className="field">Instagram<input className="input" value={f.instagram} onChange={set('instagram')} placeholder="@perfil" /></label>
        <label className="field">CPF ou CNPJ<input className="input" value={f.document} onChange={set('document')} /></label>
        <label className="field">Status<select className="input" value={f.status} onChange={set('status')}>{STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="field full">Endereço<input className="input" value={f.address} onChange={set('address')} /></label>
        <label className="field full">Observações<textarea className="input" value={f.notes} onChange={set('notes')} /></label>
      </div>
      <div className="row wrap">
        <button className="btn primary">Salvar</button>
        {c && !del && <button type="button" className="btn danger" onClick={() => setDel(true)}>Excluir</button>}
        {del && <><span className="small">Excluir este cliente?</span><button type="button" className="btn danger" onClick={remove}>Sim, excluir</button></>}
      </div>
    </form>
  )
}

export default function Clients() {
  const q = useTable<Client>('clients', [{ col: 'name' }])
  const [open, setOpen] = useState<Client | 'new' | null>(null)
  const [filter, setFilter] = useState<'ativos' | 'todos'>('ativos')
  const [term, setTerm] = useState('')
  const list = (q.data ?? []).filter((c) => (filter === 'todos' || c.status === 'ativo' || c.status === 'pontual') && (!term || (c.name + ' ' + (c.contact_name ?? '')).toLowerCase().includes(term.toLowerCase())))
  return (
    <>
      <PageHead title="Clientes" sub="Contatos, dados e histórico de quem você atende." action={<button className="btn primary" onClick={() => setOpen('new')}><Plus />Novo cliente</button>} />
      <div className="row wrap" style={{ marginBottom: 16 }}>
        <Seg label="Filtro" value={filter} onChange={setFilter} options={[{ id: 'ativos', label: 'Ativos' }, { id: 'todos', label: 'Todos' }]} />
        <div className="row grow" style={{ maxWidth: 360, gap: 8 }}><Search style={{ width: 18, color: 'var(--text-3)' }} /><input className="input" placeholder="Buscar cliente" value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Buscar cliente" /></div>
      </div>
      <div className="group">
        {q.isLoading ? <div style={{ padding: 16 }}><Skeleton /></div> : list.length ? list.map((c) => {
          const wa = waLink(c.whatsapp ?? c.phone)
          return (
            <div className="item link" key={c.id} onClick={() => setOpen(c)}>
              <span className="avatar">{c.name.charAt(0).toUpperCase()}</span>
              <span className="grow">{c.name}<span className="sub" style={{ display: 'block' }}>{[c.contact_name, c.email, c.instagram].filter(Boolean).join(' · ') || 'Sem contato cadastrado'}</span></span>
              {c.status !== 'ativo' && <span className="pill">{STATUS.find((s) => s[0] === c.status)?.[1]}</span>}
              {wa && <a className="btn icon plain" href={wa} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${c.name}`} onClick={(e) => e.stopPropagation()}><MessageCircle /></a>}
            </div>
          )
        }) : <Empty icon={<Users />} title="Nenhum cliente aqui" text="Cadastre o primeiro ou converta uma negociação do CRM." />}
      </div>
      <Sheet open={!!open} onClose={() => setOpen(null)} label="Cliente">
        {open && <ClientForm c={open === 'new' ? null : open} onDone={() => setOpen(null)} />}
      </Sheet>
    </>
  )
}
