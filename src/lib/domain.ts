export type Plan = 'conteudo' | 'casamento' | 'completo'
export type ProjectType = 'empresarial' | 'casamento' | 'outros'


export const PROJECT_TYPES: Record<ProjectType, { name: string; desc: string; eventType: string }> = {
  empresarial: { name: 'Empresarial', desc: 'Marcas, empresas e conteúdo para redes', eventType: 'Captação business' },
  casamento: { name: 'Casamento', desc: 'Casamentos, noivados e eventos', eventType: 'Captação casamento' },
  outros: { name: 'Outros', desc: 'Ensaios, estúdio e trabalhos avulsos', eventType: 'Outro' },
}
// Plano único: todos os tipos de projeto ficam disponíveis para qualquer estúdio.
export const allowedTypes = (_plan?: Plan): ProjectType[] => ['empresarial', 'casamento', 'outros']

export const EVENT_TYPES: { name: string; color: string }[] = [
  { name: 'Captação business', color: 'var(--t-business)' },
  { name: 'Reunião com cliente', color: 'var(--t-reuniao)' },
  { name: 'Captação casamento', color: 'var(--t-casamento)' },
  { name: 'Fotografia em estúdio', color: 'var(--t-estudio)' },
  { name: 'Outro', color: 'var(--t-outro)' },
]
export const eventColor = (t: string) => (EVENT_TYPES.find((e) => e.name === t) ?? EVENT_TYPES[4]).color
export const typeColor = (t: ProjectType) => eventColor(PROJECT_TYPES[t].eventType)

export const STATUSES = ['Planejamento', 'Pré-produção', 'Gravado', 'Em edição', 'Entregue'] as const
export const SCRIPT_STATUSES = ['Rascunho', 'Em revisão', 'Aprovado', 'Gravado'] as const
export const FORMATS = ['Reels', 'Stories', 'Carrossel/foto', 'YouTube', 'Institucional', 'Outro']

export const BRIEFING: Record<ProjectType, string[]> = {
  empresarial: ['Qual o objetivo do vídeo?', 'Quem é o público?', 'Qual a mensagem principal?', 'Onde vai ser publicado? (Reels, Stories, YouTube, site)', 'Referências que o cliente gosta (links)', 'Tom de voz da marca', 'O que não pode aparecer?', 'Data de publicação'],
  casamento: ['Nomes dos noivos', 'Data e horário da cerimônia', 'Local da cerimônia', 'Local da festa', 'Onde será o making of de cada um?', 'Momentos que não podem faltar', 'Músicas especiais (entrada, valsa)', 'Pessoas importantes para registrar', 'Contato do cerimonial'],
  outros: ['Qual o objetivo do trabalho?', 'O que vai ser registrado?', 'Local', 'Referências', 'Observações'],
}
export const WEDDING_TIMELINE: [string, string, string][] = [
  ['08:00', 'Making of da noiva', ''], ['09:30', 'Making of do noivo', ''], ['15:30', 'Chegada dos convidados', ''],
  ['16:00', 'Cerimônia', ''], ['17:00', 'Fotos com família e padrinhos', ''], ['18:00', 'Ensaio dos noivos', ''],
  ['19:30', 'Entrada na festa', ''], ['20:00', 'Primeira dança', ''], ['21:30', 'Corte do bolo', ''], ['22:00', 'Festa', ''],
]

export type Org = { id: string; name: string; plan: Plan; plan_prices: Record<Plan, number>; seat_price_cents: number; max_staff: number; trial_ends_at: string; access_status?: 'trial' | 'active' | 'past_due' | 'suspended' | 'canceled' }

/** Acesso liberado: assinatura ativa (ou atrasada, ainda com acesso) ou teste dentro do prazo. Espelha org_has_access() do banco. */
export const hasAccess = (o?: Org | null) => !o || !o.access_status || o.access_status === 'active' || o.access_status === 'past_due' || (o.access_status === 'trial' && new Date(o.trial_ends_at) > new Date())
export const trialDaysLeft = (o?: Org | null) => (o?.access_status === 'trial' ? Math.max(0, Math.ceil((new Date(o.trial_ends_at).getTime() - Date.now()) / 864e5)) : null)
export type Profile = { id: string; full_name: string; email: string | null; username: string | null; theme: 'noite' | 'claro' | 'auto' }
export type Member = { user_id: string; role: 'admin' | 'employee'; status: 'active' | 'disabled'; profile?: Profile }
export type Project = { id: string; organization_id: string; name: string; client_name: string; type: ProjectType; status: string; budget_origin: string; budget_ref: string | null; due_on: string | null; notes: string | null; briefing_done: boolean; created_at: string }
export type CalEvent = { id: string; organization_id: string; title: string; type: string; starts_on: string; start_time: string | null; end_time: string | null; place: string | null; notes: string | null; project_id: string | null; team: string[] }
export type Task = { id: string; title: string; done: boolean; due_on: string | null; assignee_id: string | null; project_id: string | null; created_at: string }
