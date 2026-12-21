// Configuração comercial central do fokolab.
// Nomes, preços e condições ficam SÓ aqui: a landing page, o cadastro e as Configurações leem deste arquivo.
// Preços em centavos. Altere aqui e todo o produto acompanha.

export type PlanId = 'conteudo' | 'casamento' | 'completo' // ids internos (banco)
export type Slug = 'agency' | 'studio' | 'all' // ids públicos (URL, campanhas)

export const BRAND = {
  name: 'fokolab',
  tagline: 'Seu negócio em foco.',
  signature: 'A plataforma de gestão para quem vive de criar.',
  domain: 'https://fokolab.com.br',
}

export const PLANS: {
  id: PlanId; slug: Slug; name: string; short: string; audience: string; desc: string
  monthlyCents: number | null; highlight?: boolean; includes: string[]
}[] = [
  {
    id: 'conteudo', slug: 'agency', name: 'fokolab Agency', short: 'Agency',
    audience: 'Para agências e produtoras.',
    desc: 'Gestão de agências, produtoras e produção de conteúdo.',
    monthlyCents: 14900,
    includes: ['Projetos empresariais', 'Briefing por projeto', 'Roteiros por vídeo', 'Agenda de gravações', 'Tarefas e equipe', 'Chat da equipe'],
  },
  {
    id: 'casamento', slug: 'studio', name: 'fokolab Studio', short: 'Studio',
    audience: 'Para fotógrafos e estúdios.',
    desc: 'Gestão de fotografia, ensaios, eventos e casamentos.',
    monthlyCents: 14900,
    includes: ['Projetos de casamento e eventos', 'Questionário dos noivos', 'Cronograma do dia', 'Agenda de eventos e ensaios', 'Tarefas e equipe', 'Chat da equipe'],
  },
  {
    id: 'completo', slug: 'all', name: 'fokolab All', short: 'All',
    audience: 'Para operações integradas.',
    desc: 'Agency e Studio integrados na mesma conta.',
    monthlyCents: 17900, highlight: true,
    includes: ['Tudo do Agency', 'Tudo do Studio', 'Agenda unificada', 'Uma equipe para as duas operações'],
  },
]

export const SEAT = { priceCents: 2900, max: 2, label: 'Acesso extra de equipe' }

// Modalidade anual ainda não definida: o seletor mensal/anual só aparece quando houver valor aqui.
export const ANNUAL: Record<PlanId, number> | null = null

export const planBySlug = (s?: string | null) => PLANS.find((p) => p.slug === s)
export const planById = (id?: string | null) => PLANS.find((p) => p.id === id)

// O que existe hoje no produto. A landing só anuncia como disponível o que está 'on'.
export const FEATURES: { name: string; status: 'on' | 'soon'; modules: Slug[] }[] = [
  { name: 'Meu dia com tarefas e agenda de hoje', status: 'on', modules: ['agency', 'studio', 'all'] },
  { name: 'Agenda com cores por tipo de captação', status: 'on', modules: ['agency', 'studio', 'all'] },
  { name: 'Projetos com etapas', status: 'on', modules: ['agency', 'studio', 'all'] },
  { name: 'Briefing personalizável por projeto', status: 'on', modules: ['agency', 'studio', 'all'] },
  { name: 'Roteiros por vídeo, com status', status: 'on', modules: ['agency', 'all'] },
  { name: 'Questionário dos noivos', status: 'on', modules: ['studio', 'all'] },
  { name: 'Cronograma do dia do casamento', status: 'on', modules: ['studio', 'all'] },
  { name: 'Dias de gravação ligados à agenda', status: 'on', modules: ['agency', 'studio', 'all'] },
  { name: 'Tarefas por pessoa e prazo', status: 'on', modules: ['agency', 'studio', 'all'] },
  { name: 'Chat interno da equipe', status: 'on', modules: ['agency', 'studio', 'all'] },
  { name: 'Equipe sem acesso a valores', status: 'on', modules: ['agency', 'studio', 'all'] },
  { name: 'Tema claro ou escuro, celular e Mac', status: 'on', modules: ['agency', 'studio', 'all'] },
  { name: 'CRM e funil de vendas', status: 'soon', modules: ['agency', 'studio', 'all'] },
  { name: 'Orçamentos e propostas', status: 'soon', modules: ['agency', 'studio', 'all'] },
  { name: 'Contratos e parcelamentos', status: 'soon', modules: ['agency', 'studio', 'all'] },
  { name: 'Financeiro: a receber, fluxo de caixa e resultado', status: 'soon', modules: ['agency', 'studio', 'all'] },
  { name: 'Fila de edição e aprovação pelo cliente', status: 'soon', modules: ['agency', 'all'] },
  { name: 'Galeria de fotos com seleção e entregas', status: 'soon', modules: ['studio', 'all'] },
]
