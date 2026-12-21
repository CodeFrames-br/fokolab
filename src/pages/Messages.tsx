import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { MessageCircle, ArrowUp } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { memberName, useSession } from '../lib/session'
import { timeAgo } from '../lib/format'
import { Empty, PageHead, Skeleton } from '../components/ui'

type Msg = { id: string; author_id: string; body: string; created_at: string }

export default function Messages() {
  const { org, session, members } = useSession()
  const uid = session!.user.id
  const qc = useQueryClient()
  const [text, setText] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const q = useQuery({
    queryKey: ['messages', org?.id], enabled: !!org,
    queryFn: async () => ((await supabase.from('messages').select('*').eq('organization_id', org!.id).order('created_at', { ascending: false }).limit(200)).data ?? []).reverse() as Msg[],
  })
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight })
    if (!org) return
    supabase.from('message_reads').upsert({ organization_id: org.id, user_id: uid, last_read_at: new Date().toISOString() })
      .then(() => qc.invalidateQueries({ queryKey: ['badges'] }))
  }, [q.data, org, uid, qc])

  const send = async (e?: FormEvent) => {
    e?.preventDefault()
    const body = text.trim()
    if (!body) return
    setText('')
    const temp: Msg = { id: 'tmp' + Date.now(), author_id: uid, body, created_at: new Date().toISOString() }
    qc.setQueryData<Msg[]>(['messages', org?.id], (old) => [...(old ?? []), temp])
    await supabase.from('messages').insert({ organization_id: org!.id, body })
    qc.invalidateQueries({ queryKey: ['messages'] })
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }

  const list = q.data ?? []
  return (
    <>
      <PageHead title="Fala com a equipe" sub="Um canal só do estúdio, sem misturar com o WhatsApp pessoal." />
      <div className="card">
        <div className="chat" ref={box} aria-live="polite">
          {q.isLoading ? <Skeleton /> : list.length ? list.map((m, i) => {
            const mine = m.author_id === uid
            const showMeta = i === 0 || list[i - 1].author_id !== m.author_id
            return (
              <div key={m.id} style={{ display: 'contents' }}>
                {showMeta && <div className={'bubble-meta' + (mine ? ' mine' : '')}>{mine ? 'Você' : memberName(members, m.author_id) || 'Ex-membro'} · {timeAgo(m.created_at)}</div>}
                <div className={'bubble' + (mine ? ' mine' : '')}>{m.body}</div>
              </div>
            )
          }) : <Empty icon={<MessageCircle />} title="Nenhuma mensagem ainda" text="Escreva a primeira para a equipe." />}
        </div>
        <form className="composer" onSubmit={send}>
          <textarea className="input" rows={1} placeholder="Mensagem" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} aria-label="Mensagem" />
          <button className="btn primary icon" style={{ width: 44, height: 44 }} aria-label="Enviar" disabled={!text.trim()}><ArrowUp /></button>
        </form>
      </div>
    </>
  )
}
