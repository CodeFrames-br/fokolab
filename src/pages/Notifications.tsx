import { useEffect } from 'react'
import { Bell } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/session'
import { timeAgo } from '../lib/format'
import { Empty, PageHead, Skeleton } from '../components/ui'

export default function Notifications() {
  const { session } = useSession()
  const uid = session!.user.id
  const qc = useQueryClient()
  const q = useQuery({
    queryKey: ['notifications', uid],
    queryFn: async () => (await supabase.from('notifications').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(100)).data ?? [],
  })
  useEffect(() => {
    if (!q.data?.some((n) => !n.read_at)) return
    supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', uid).is('read_at', null)
      .then(() => qc.invalidateQueries({ queryKey: ['badges'] }))
  }, [q.data, uid, qc])
  return (
    <>
      <PageHead title="Notificações" sub="O que mudou no estúdio." />
      <div className="group">
        {q.isLoading ? <div style={{ padding: 16 }}><Skeleton /></div> :
          q.data?.length ? q.data.map((n) => (
            <div className="item" key={n.id}>
              {!n.read_at && <span className="dot" style={{ background: 'var(--accent)', width: 8, height: 8 }} />}
              <span className="grow">{n.body}</span>
              <span className="small faint">{timeAgo(n.created_at)}</span>
            </div>
          )) : <Empty icon={<Bell />} title="Tudo em dia" text="Avisos de tarefas, agenda e mensagens aparecem aqui." />}
      </div>
    </>
  )
}
