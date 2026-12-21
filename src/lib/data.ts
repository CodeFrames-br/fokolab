import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import { useSession } from './session'
import type { CalEvent, Project, Task } from './domain'

const must = <T,>(r: { data: T | null; error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message)
  return r.data as T
}

export function useEvents() {
  const { org } = useSession()
  return useQuery({
    queryKey: ['events', org?.id], enabled: !!org,
    queryFn: async () => must(await supabase.from('calendar_events').select('*').eq('organization_id', org!.id).order('starts_on').order('start_time', { nullsFirst: true })) as CalEvent[],
  })
}
export function useTasks() {
  const { org } = useSession()
  return useQuery({
    queryKey: ['tasks', org?.id], enabled: !!org,
    queryFn: async () => must(await supabase.from('tasks').select('*').eq('organization_id', org!.id).order('done').order('due_on', { nullsFirst: false }).order('created_at', { ascending: false })) as Task[],
  })
}
export function useProjects() {
  const { org } = useSession()
  return useQuery({
    queryKey: ['projects', org?.id], enabled: !!org,
    queryFn: async () => {
      const p = must(await supabase.from('projects').select('*').eq('organization_id', org!.id).order('created_at', { ascending: false })) as Project[]
      const ids = p.map((x) => x.id)
      const counts: Record<string, { scripts: number; timeline: number }> = {}
      if (ids.length) {
        const s = must(await supabase.from('scripts').select('project_id').in('project_id', ids)) as { project_id: string }[]
        const t = must(await supabase.from('timeline_items').select('project_id').in('project_id', ids)) as { project_id: string }[]
        ids.forEach((id) => (counts[id] = { scripts: s.filter((x) => x.project_id === id).length, timeline: t.filter((x) => x.project_id === id).length }))
      }
      return p.map((x) => ({ ...x, _counts: counts[x.id] ?? { scripts: 0, timeline: 0 } }))
    },
  })
}

/** Gravação/insert/update/delete genéricos com atualização otimista e recarga das listas afetadas */
export function useSave(table: string, keys: string[][]) {
  const qc = useQueryClient()
  const { org } = useSession()
  return useMutation({
    mutationFn: async (op: { kind: 'insert' | 'update' | 'delete'; id?: string; values?: Record<string, unknown> }) => {
      if (op.kind === 'insert') return must(await supabase.from(table).insert({ organization_id: org!.id, ...op.values }).select().single())
      if (op.kind === 'update') return must(await supabase.from(table).update(op.values!).eq('id', op.id!).select().single())
      must(await supabase.from(table).delete().eq('id', op.id!))
      return null
    },
    onSettled: () => keys.forEach((k) => qc.invalidateQueries({ queryKey: k })),
  })
}

export async function notify(orgId: string, body: string, userId?: string | null) {
  await supabase.rpc('notify', { p_org: orgId, p_body: body, p_user: userId ?? null })
}

/** Lista genérica de uma tabela do estúdio, com ordenação */
export function useTable<T = Record<string, unknown>>(table: string, order: { col: string; asc?: boolean }[] = [{ col: 'created_at', asc: false }], enabled = true) {
  const { org } = useSession()
  return useQuery({
    queryKey: [table, org?.id],
    enabled: !!org && enabled,
    queryFn: async () => {
      let q = supabase.from(table).select('*').eq('organization_id', org!.id)
      order.forEach((o) => { q = q.order(o.col, { ascending: o.asc ?? true }) })
      return must(await q) as T[]
    },
  })
}
