import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import type { Member, Org, Profile } from './domain'
import { applyTheme, savedTheme } from './theme'

type Ctx = {
  session: Session | null
  ready: boolean
  profile: Profile | null
  org: Org | null
  role: 'admin' | 'employee' | null
  isOwner: boolean
  members: Member[]
  loading: boolean
  refresh: () => void
}
const SessionCtx = createContext<Ctx | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const qc = useQueryClient()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) qc.clear() })
    return () => data.subscription.unsubscribe()
  }, [qc])

  const uid = session?.user.id
  const q = useQuery({
    queryKey: ['me', uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', uid!).single()
      const { data: mem } = await supabase.from('organization_members').select('organization_id, role, status').eq('user_id', uid!).eq('status', 'active').limit(1).maybeSingle()
      let org: Org | null = null
      let members: Member[] = []
      if (mem) {
        const { data: o } = await supabase.from('organizations').select('*').eq('id', mem.organization_id).single()
        org = o as Org
        const { data: ms } = await supabase.from('organization_members').select('user_id, role, status').eq('organization_id', mem.organization_id)
        const ids = (ms ?? []).map((m) => m.user_id)
        const { data: ps } = await supabase.from('profiles').select('*').in('id', ids)
        members = (ms ?? []).map((m) => ({ ...(m as Member), profile: (ps ?? []).find((p) => p.id === m.user_id) as Profile }))
      }
      return { profile: profile as Profile, org, role: (mem?.role ?? null) as Ctx['role'], members }
    },
  })

  useEffect(() => {
    const t = q.data?.profile?.theme
    if (t && t !== savedTheme()) applyTheme(t)
  }, [q.data?.profile?.theme])

  const value: Ctx = {
    session, ready,
    profile: q.data?.profile ?? null,
    org: q.data?.org ?? null,
    role: q.data?.role ?? null,
    isOwner: q.data?.role === 'admin',
    members: q.data?.members ?? [],
    loading: !!uid && q.isLoading,
    refresh: () => qc.invalidateQueries({ queryKey: ['me'] }),
  }
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>
}

export function useSession() {
  const c = useContext(SessionCtx)
  if (!c) throw new Error('SessionProvider ausente')
  return c
}
export const memberName = (members: Member[], id?: string | null) =>
  members.find((m) => m.user_id === id)?.profile?.full_name ?? ''
