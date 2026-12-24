// Configuração comercial central do fokolab.
// Nomes, preços, limites, recursos e perguntas frequentes ficam SÓ aqui:
// a landing page, as páginas por segmento, o cadastro e as Configurações leem deste arquivo.
// Preços em centavos. Altere aqui e todo o produto acompanha.

export type PlanId = 'conteudo' | 'casamento' | 'completo' // ids internos (banco)


export const BRAND = {
  name: 'fokolab',
  tagline: 'Seu negócio em foco.',
  signature: 'A plataforma de gestão para quem vive de criar.',
  concept: 'Criado por quem vive de criar.',
  domain: 'https://fokolab.com.br',
}

// Plano único: tudo incluído. O id interno no banco é 'completo' (libera todos os tipos de projeto).
export type Period = 'mensal' | 'anual'
export const PLAN = {
  id: 'completo' as PlanId,
  name: 'fokolab',
  audience: 'Tudo o que o seu negócio criativo precisa.',
  desc: 'Comercial, produção, conteúdo, equipe e financeiro em um único ambiente, para quem cria conteúdo ou registra histórias.',
  monthlyCents: 8990,
  annualCents: 80000,
  includes: ['CRM, clientes, orçamentos e contratos', 'Projetos com briefing, roteiro ou cronograma', 'Calendário de conteúdo', 'Agenda de gravações, ensaios e eventos', 'Fila de edição, aprovação e entregas', 'Financeiro com cobrança Pix', 'Relatórios do negócio', 'Tarefas e chat da equipe'],
}
export const PERIOD_LABEL: Record<Period, string> = { mensal: 'Mensal', anual: 'Anual' }
export const ANNUAL_SAVING = PLAN.monthlyCents * 12 - PLAN.annualCents // R$ 278,80
export const ANNUAL_PER_MONTH = Math.round(PLAN.annualCents / 12) // R$ 66,67
export const ANNUAL_OFF_PCT = Math.round((ANNUAL_SAVING / (PLAN.monthlyCents * 12)) * 100) // 26%

// Acessos de equipe além do dono. O plano inclui só o acesso do dono.
// Para ampliar o limite no futuro, altere só `max` (o simulador e o cadastro acompanham).
export const SEAT = { priceCents: 1990, max: 2, label: 'Acesso adicional de equipe' }

// Teste grátis: dias de acesso completo, sem cartão, a partir do cadastro (o banco usa o mesmo prazo).
export const TRIAL_DAYS = 3
export const CTA = { label: 'Quero experimentar', note: `${TRIAL_DAYS} dias grátis, sem cartão.` }

export const parsePeriod = (s?: string | null): Period => (s === 'anual' ? 'anual' : 'mensal')
export const clampExtras = (n: unknown) => Math.max(0, Math.min(SEAT.max, Math.floor(Number(n) || 0)))
// Total cobrado por período (mensal: por mês; anual: por ano, com os acessos extras multiplicados por 12).
export const periodTotal = (period: Period, extras: number) =>
  period === 'anual' ? PLAN.annualCents + clampExtras(extras) * SEAT.priceCents * 12 : PLAN.monthlyCents + clampExtras(extras) * SEAT.priceCents
export const reais = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })

// O que existe hoje no produto, por plano. 'soon' aparece como "Em breve"; 'no' como "Não incluído".
export type Avail = 'yes' | 'soon'
export const FEATURE_GROUPS = ['Gestão', 'Comercial', 'Produção', 'Conteúdo', 'Fotografia e eventos', 'Financeiro', 'Equipe', 'Recursos adicionais'] as const
type F = { name: string; group: (typeof FEATURE_GROUPS)[number]; status: Avail }
export const FEATURES: F[] = [
  { group: 'Gestão', name: 'Meu dia com tarefas e agenda de hoje', status: 'yes' },
  { group: 'Gestão', name: 'Agenda com cores por tipo de compromisso', status: 'yes' },
  { group: 'Gestão', name: 'Notificações em tempo real', status: 'yes' },
  { group: 'Gestão', name: 'Relatórios do negócio', status: 'yes' },
  { group: 'Comercial', name: 'Cadastro de clientes', status: 'yes' },
  { group: 'Comercial', name: 'CRM com funil de negociações', status: 'yes' },
  { group: 'Comercial', name: 'Orçamentos com aprovação online', status: 'yes' },
  { group: 'Comercial', name: 'Contratos com parcelas', status: 'yes' },
  { group: 'Produção', name: 'Projetos com etapas', status: 'yes' },
  { group: 'Produção', name: 'Briefing por projeto', status: 'yes' },
  { group: 'Produção', name: 'Roteiros por vídeo, com status', status: 'yes' },
  { group: 'Produção', name: 'Dias de gravação ligados à agenda', status: 'yes' },
  { group: 'Produção', name: 'Fila de edição por editor', status: 'yes' },
  { group: 'Produção', name: 'Aprovação de vídeos pelo cliente', status: 'yes' },
  { group: 'Produção', name: 'Entregas e arquivos por projeto', status: 'yes' },
  { group: 'Conteúdo', name: 'Calendário de conteúdo por cliente', status: 'yes' },
  { group: 'Fotografia e eventos', name: 'Questionário dos noivos', status: 'yes' },
  { group: 'Fotografia e eventos', name: 'Cronograma do dia do casamento', status: 'yes' },
  { group: 'Fotografia e eventos', name: 'Aviso de data de evento já vendida', status: 'yes' },
  { group: 'Fotografia e eventos', name: 'Galeria de fotos com seleção pelo cliente', status: 'soon' },
  { group: 'Financeiro', name: 'Recebido, a receber e despesas', status: 'yes' },
  { group: 'Financeiro', name: 'Resultado e previsão do mês', status: 'yes' },
  { group: 'Financeiro', name: 'Cobrança com QR Code Pix', status: 'yes' },
  { group: 'Financeiro', name: 'Valores visíveis só para o dono', status: 'yes' },
  { group: 'Equipe', name: 'Tarefas por pessoa e prazo', status: 'yes' },
  { group: 'Equipe', name: 'Chat interno da equipe', status: 'yes' },
  { group: 'Equipe', name: `Até ${SEAT.max} acessos adicionais`, status: 'yes' },
  { group: 'Recursos adicionais', name: 'Tema claro ou escuro', status: 'yes' },
  { group: 'Recursos adicionais', name: 'Funciona no celular e no computador', status: 'yes' },
]
export const featureNames = () => FEATURES.filter((f) => f.status === 'yes').map((f) => f.name)

// Perguntas frequentes. `pending: true` = regra comercial ainda não definida pelo dono do sistema:
// a pergunta NÃO é publicada até ganhar uma resposta real.
export const FAQ: { q: string; a: string; pending?: true }[] = [
  { q: 'Para quem é o fokolab?', a: 'Para quem vive de criar: agências, produtoras, designers, social medias, videomakers, freelancers, fotógrafos, filmmakers de casamento e estúdios. Serve tanto para quem trabalha sozinho quanto para equipes pequenas.' },
  { q: 'O que está incluído no plano?', a: 'Tudo: comercial (CRM, clientes, orçamentos e contratos), produção (projetos, briefings, roteiros, gravações, fila de edição, aprovação e entregas), calendário de conteúdo, casamentos (questionário dos noivos e cronograma do dia), financeiro com cobrança Pix, relatórios, tarefas e chat da equipe.' },
  { q: 'Funciona para conteúdo e para casamentos ao mesmo tempo?', a: 'Sim. Projetos empresariais, casamentos e ensaios convivem na mesma agenda, no mesmo financeiro e com a mesma equipe.' },
  { q: 'Quanto custa?', a: `${reais(PLAN.monthlyCents)} por mês, ou ${reais(PLAN.annualCents)} por ano no plano anual (o equivalente a ${reais(ANNUAL_PER_MONTH)} por mês, economia de ${reais(ANNUAL_SAVING)} no ano).` },
  { q: 'Funciona para quem trabalha sozinho?', a: 'Sim. O plano já inclui o seu acesso de dono. Você adiciona pessoas da equipe só quando precisar.' },
  { q: 'Posso adicionar colaboradores?', a: `Sim. O dono cria o acesso de cada pessoa com e-mail e senha inicial, até ${SEAT.max} acessos adicionais.` },
  { q: 'Quanto custa cada acesso adicional?', a: `${reais(SEAT.priceCents)} por mês por pessoa. O acesso do dono já está incluído no plano.` },
  { q: 'Minha equipe consegue visualizar meus dados financeiros?', a: 'Não. Existem dois níveis de acesso: dono e equipe. A equipe não vê orçamentos, valores das negociações, o Financeiro nem os Relatórios.' },
  { q: 'Posso acessar pelo celular?', a: 'Sim. O fokolab funciona no navegador do celular e do computador. No iPhone e no Mac, você pode adicioná-lo à tela de início ou ao Dock e usar como um app.' },
  { q: 'Como funciona a segurança das informações?', a: 'Cada empresa só enxerga os próprios dados: o isolamento é feito por regras de acesso dentro do banco de dados, e não apenas na tela. O acesso é por e-mail e senha, a conexão é segura (HTTPS) e os dados ficam em nuvem, em servidores no Brasil (São Paulo).' },
  { q: 'Posso testar antes de pagar?', a: `Sim. Você tem ${TRIAL_DAYS} dias grátis com tudo liberado, sem cadastrar cartão. No fim do teste, escolhe o plano mensal ou anual para continuar usando.` },
  { q: 'Como funciona o pagamento?', a: 'A assinatura é feita pelo Asaas, uma plataforma de pagamentos: você escolhe mensal ou anual e paga com cartão de crédito, Pix ou boleto, na página segura do Asaas.' },
  { q: 'Posso trocar do mensal para o anual?', a: '', pending: true },
  { q: 'Como funciona o cancelamento?', a: '', pending: true },
  { q: 'O que acontece com meus dados se eu cancelar?', a: '', pending: true },
  { q: 'Como funciona o suporte?', a: '', pending: true },
]
export const publishedFaq = () => FAQ.filter((f) => !f.pending)

// Vídeo institucional (~60s). Enquanto for null, a demonstração interativa é a experiência principal
// e nenhum player aparece.
export const INSTITUTIONAL_VIDEO: { src: string; poster?: string } | null = null

export const LINKS = { signup: '/cadastro', login: '/login', terms: '/termos-de-uso', privacy: '/politica-de-privacidade', contact: '/contato' }
