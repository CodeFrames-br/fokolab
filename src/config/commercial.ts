// Configuração comercial central do fokolab.
// Nomes, preços, limites, recursos e perguntas frequentes ficam SÓ aqui:
// a landing page, as páginas por segmento, o cadastro e as Configurações leem deste arquivo.
// Preços em centavos. Altere aqui e todo o produto acompanha.

export type PlanId = 'conteudo' | 'casamento' | 'completo' // ids internos (banco)
export type Slug = 'creative' | 'studio' | 'one' // ids públicos (URL, campanhas)

export const BRAND = {
  name: 'fokolab',
  tagline: 'Seu negócio em foco.',
  signature: 'A plataforma de gestão para quem vive de criar.',
  concept: 'Criado por quem vive de criar.',
  domain: 'https://fokolab.com.br',
}

export const PLANS: {
  id: PlanId; slug: Slug; name: string; short: string; audience: string; desc: string; signupTitle: string
  monthlyCents: number | null; highlight?: boolean; includes: string[]
}[] = [
  {
    id: 'conteudo', slug: 'creative', name: 'fokolab Creative', short: 'Creative',
    audience: 'Para quem vive de criar conteúdo.',
    desc: 'Agências, produtoras, designers, social medias, videomakers e freelancers.',
    signupTitle: 'Crie seu espaço criativo.',
    monthlyCents: 6990,
    includes: ['Clientes, CRM e orçamentos', 'Projetos com briefing e roteiros', 'Agenda de gravações', 'Fila de edição e aprovação', 'Financeiro com cobrança Pix', 'Tarefas, equipe e chat'],
  },
  {
    id: 'casamento', slug: 'studio', name: 'fokolab Studio', short: 'Studio',
    audience: 'Para quem vive de registrar histórias.',
    desc: 'Fotógrafos, filmmakers de casamento, estúdios fotográficos e profissionais de eventos.',
    signupTitle: 'Crie seu estúdio.',
    monthlyCents: 6990,
    includes: ['Clientes, CRM e orçamentos', 'Contratos com parcelas', 'Questionário dos noivos', 'Cronograma do casamento', 'Agenda de ensaios e eventos', 'Financeiro, tarefas e equipe'],
  },
  {
    id: 'completo', slug: 'one', name: 'fokolab One', short: 'One',
    audience: 'Tudo o que seu negócio criativo precisa.',
    desc: 'Todos os recursos do Creative e do Studio em um único ambiente, com gestão integrada.',
    signupTitle: 'Crie seu espaço de trabalho.',
    monthlyCents: 11990, highlight: true,
    includes: ['Tudo do Creative', 'Tudo do Studio', 'Agenda unificada', 'Financeiro consolidado', 'Uma equipe para as duas operações'],
  },
]

// Acessos de equipe além do dono. O dono está incluído no valor do plano.
// Para ampliar o limite no futuro, altere só `max` (o simulador e o cadastro acompanham).
export const SEAT = { priceCents: 2900, max: 2, label: 'Acesso adicional de equipe' }

// Modalidade anual ainda não definida: o seletor mensal/anual só aparece quando houver valor aqui.
export const ANNUAL: Record<PlanId, number> | null = null

// Período de teste: não existe configuração real. Mantenha null até existir.
export const TRIAL_DAYS: number | null = null

// Nomes antigos continuam valendo em links e campanhas já publicados.
const LEGACY_SLUG: Record<string, Slug> = { agency: 'creative', all: 'one' }
export const planBySlug = (s?: string | null) => PLANS.find((p) => p.slug === (s && LEGACY_SLUG[s] ? LEGACY_SLUG[s] : s))
export const planById = (id?: string | null) => PLANS.find((p) => p.id === id)
export const clampExtras = (n: unknown) => Math.max(0, Math.min(SEAT.max, Math.floor(Number(n) || 0)))
export const monthlyTotal = (slug: Slug, extras: number) => (planBySlug(slug)?.monthlyCents ?? 0) + clampExtras(extras) * SEAT.priceCents
export const reais = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })

const pCreative = planBySlug('creative')!.monthlyCents!, pStudio = planBySlug('studio')!.monthlyCents!, pOne = planBySlug('one')!.monthlyCents!
export const ALL_DIFF = pOne - Math.max(pCreative, pStudio) // R$ 50
export const ALL_SAVING = pCreative + pStudio - pOne // R$ 19,90

// O que existe hoje no produto, por plano. 'soon' aparece como "Em breve"; 'no' como "Não incluído".
export type Avail = 'yes' | 'no' | 'soon'
export const FEATURE_GROUPS = ['Gestão', 'Comercial', 'Produção', 'Fotografia e eventos', 'Financeiro', 'Equipe', 'Recursos adicionais'] as const
type F = { name: string; group: (typeof FEATURE_GROUPS)[number]; plans: Record<Slug, Avail> }
const all = { creative: 'yes', studio: 'yes', one: 'yes' } as const
const agencyOnly = { creative: 'yes', studio: 'no', one: 'yes' } as const
const studioOnly = { creative: 'no', studio: 'yes', one: 'yes' } as const
export const FEATURES: F[] = [
  { group: 'Gestão', name: 'Meu dia com tarefas e agenda de hoje', plans: all },
  { group: 'Gestão', name: 'Agenda com cores por tipo de compromisso', plans: all },
  { group: 'Gestão', name: 'Notificações em tempo real', plans: all },
  { group: 'Gestão', name: 'Cadastro de clientes', plans: all },
  { group: 'Comercial', name: 'CRM com funil de negociações', plans: all },
  { group: 'Comercial', name: 'Orçamentos com aprovação online', plans: all },
  { group: 'Comercial', name: 'Contratos com parcelas', plans: all },
  { group: 'Produção', name: 'Projetos com etapas', plans: all },
  { group: 'Produção', name: 'Briefing por projeto', plans: all },
  { group: 'Produção', name: 'Roteiros por vídeo, com status', plans: agencyOnly },
  { group: 'Produção', name: 'Dias de gravação ligados à agenda', plans: all },
  { group: 'Produção', name: 'Fila de edição por editor', plans: agencyOnly },
  { group: 'Produção', name: 'Aprovação de vídeos pelo cliente', plans: agencyOnly },
  { group: 'Produção', name: 'Entregas e arquivos por projeto', plans: all },
  { group: 'Fotografia e eventos', name: 'Questionário dos noivos', plans: studioOnly },
  { group: 'Fotografia e eventos', name: 'Cronograma do dia do casamento', plans: studioOnly },
  { group: 'Fotografia e eventos', name: 'Aviso de data de evento já vendida', plans: all },
  { group: 'Fotografia e eventos', name: 'Galeria de fotos com seleção pelo cliente', plans: { creative: 'no', studio: 'soon', one: 'soon' } },
  { group: 'Financeiro', name: 'Recebido, a receber e despesas', plans: all },
  { group: 'Financeiro', name: 'Resultado e previsão do mês', plans: all },
  { group: 'Financeiro', name: 'Cobrança com QR Code Pix', plans: all },
  { group: 'Financeiro', name: 'Valores visíveis só para o dono', plans: all },
  { group: 'Equipe', name: 'Tarefas por pessoa e prazo', plans: all },
  { group: 'Equipe', name: 'Chat interno da equipe', plans: all },
  { group: 'Equipe', name: `Até ${SEAT.max} acessos adicionais`, plans: all },
  { group: 'Recursos adicionais', name: 'Tema claro ou escuro', plans: all },
  { group: 'Recursos adicionais', name: 'Funciona no celular e no computador', plans: all },
]
export const featuresFor = (slug: Slug) => FEATURES.filter((f) => f.plans[slug] !== 'no')

// Perguntas frequentes. `pending: true` = regra comercial ainda não definida pelo dono do sistema:
// a pergunta NÃO é publicada até ganhar uma resposta real.
export const FAQ: { q: string; a: string; pending?: true }[] = [
  { q: 'Para quem é o fokolab?', a: 'Para quem vive de criar: agências, mini agências, social media, produtoras, videomakers, fotógrafos, estúdios e profissionais de casamento. Serve tanto para quem trabalha sozinho quanto para equipes pequenas.' },
  { q: 'Qual a diferença entre Creative e Studio?', a: 'Os dois têm clientes, CRM, orçamentos, contratos, agenda, projetos, financeiro e equipe. O Creative tem roteiros por vídeo, fila de edição e aprovação de vídeos pelo cliente. O Studio tem o questionário dos noivos e o cronograma do dia do casamento.' },
  { q: 'Posso contratar os dois módulos?', a: `Sim. O fokolab One junta Creative e Studio na mesma conta, com uma agenda, um financeiro e uma equipe. Custa ${reais(ALL_DIFF)} a mais que um módulo sozinho.` },
  { q: 'Funciona para quem trabalha sozinho?', a: 'Sim. Você usa sozinho e adiciona pessoas da equipe só quando precisar.' },
  { q: 'Posso adicionar colaboradores?', a: `Sim. O dono cria o acesso de cada pessoa com e-mail e senha inicial, até ${SEAT.max} acessos adicionais.` },
  { q: 'Quanto custa cada acesso adicional?', a: `${reais(SEAT.priceCents)} por mês por pessoa. O acesso do dono já está incluído no plano.` },
  { q: 'Minha equipe consegue visualizar meus dados financeiros?', a: 'Não. Existem dois níveis de acesso: dono e equipe. A equipe não vê orçamentos, valores das negociações nem o Financeiro.' },
  { q: 'Posso alterar meu plano posteriormente?', a: 'Sim. O dono troca de plano em Configurações.' },
  { q: 'Posso acessar pelo celular?', a: 'Sim. O fokolab funciona no navegador do celular e do computador. No iPhone e no Mac, você pode adicioná-lo à tela de início ou ao Dock e usar como um app.' },
  { q: 'Como funciona a segurança das informações?', a: 'Cada empresa só enxerga os próprios dados: o isolamento é feito por regras de acesso dentro do banco de dados, e não apenas na tela. O acesso é por e-mail e senha, a conexão é segura (HTTPS) e os dados ficam em nuvem, em servidores no Brasil (São Paulo).' },
  { q: 'Como funciona o pagamento mensal?', a: '', pending: true },
  { q: 'Existe período de teste?', a: '', pending: true },
  { q: 'Como funciona o cancelamento?', a: '', pending: true },
  { q: 'O que acontece com meus dados se eu cancelar?', a: '', pending: true },
  { q: 'Como funciona o suporte?', a: '', pending: true },
]
export const publishedFaq = () => FAQ.filter((f) => !f.pending)

// Vídeo institucional (~60s). Enquanto for null, a demonstração interativa é a experiência principal
// e nenhum player aparece.
export const INSTITUTIONAL_VIDEO: { src: string; poster?: string } | null = null

export const LINKS = { signup: '/cadastro', login: '/login', terms: '/termos-de-uso', privacy: '/politica-de-privacidade', contact: '/contato' }
