// Segmentos do fokolab: alimentam o mega menu "Para quem", o seletor "O que você faz?" da home
// e as páginas de venda por profissão (/agencias, /fotografos…).
// Todo o texto comercial de cada segmento fica aqui. Os componentes só leem esta configuração.
import type { PhotoKey } from './photos'
import type { Slug } from './commercial'

export type MockKind = 'agency' | 'studio' | 'all'
export type Segment = {
  slug: string // rota: /<slug>
  menu: string; menuDesc: string; group: 'agencias' | 'foto' | 'outros'
  plan: Slug; kind: MockKind
  seoTitle: string; seoDesc: string
  eyebrow: string; headline: string; sub: string
  photo: PhotoKey; photo2: PhotoKey
  pains: string[]
  examples: [string, string][]
  priorities: string[]
  journey: string[]
  money: { title: string; text: string; points: string[] }
  faq: [string, string][]
  cta: string
}

const J_AGENCY = ['Cliente', 'Briefing', 'Planejamento', 'Roteiro', 'Gravação', 'Edição', 'Aprovação', 'Entrega']
const J_STUDIO = ['Primeiro contato', 'Orçamento', 'Contrato', 'Parcelas', 'Pré-wedding', 'Questionário', 'Casamento', 'Pós-produção', 'Entrega']
const J_PHOTO = ['Primeiro contato', 'Orçamento', 'Contrato', 'Briefing', 'Ensaio', 'Seleção e edição', 'Entrega', 'Cobrança']

export const SEGMENTS: Segment[] = [
  {
    slug: 'agencias', menu: 'Agências', menuDesc: 'Clientes, produção e equipe em um só lugar.', group: 'agencias', plan: 'creative', kind: 'agency',
    seoTitle: 'fokolab para agências — gestão de clientes, produção e equipe',
    seoDesc: 'CRM, orçamentos, projetos, roteiros, fila de edição, aprovação e financeiro para agências criativas.',
    eyebrow: 'fokolab para agências', headline: 'Sua agência cresceu.\nSua gestão acompanhou?',
    sub: 'Mais clientes trouxeram mais reuniões, mais roteiros, mais edições e mais cobranças. Organize a operação inteira em uma tela.',
    photo: 'reuniao', photo2: 'editor',
    pains: ['Cada cliente vive num grupo de WhatsApp diferente.', 'Você só descobre o atraso quando o cliente cobra.', 'Ninguém sabe ao certo o que está na fila de edição.', 'O faturamento cresce, mas a margem some.'],
    examples: [['Conteúdo mensal · Loja Ateliê', '8 reels, 2 gravações, aprovação por link'], ['Lançamento · Clínica Vida', 'Vídeo institucional e campanha'], ['Gestão de redes · Café Grão', 'Roteiros semanais e calendário']],
    priorities: ['CRM com funil de negociações', 'Orçamentos com aprovação online', 'Roteiros por vídeo, com status', 'Fila de edição por editor', 'Aprovação de vídeos pelo cliente', 'Cobrança com QR Code Pix'],
    journey: J_AGENCY,
    money: { title: 'Saiba quais contas realmente pagam a operação.', text: 'Mensalidades, parcelas e despesas da equipe no mesmo lugar, com o resultado do mês sempre à vista.', points: ['Mensalidades de cada cliente como cobrança', 'Despesas fixas de equipe e software', 'Atrasos destacados no resumo'] },
    faq: [['Consigo separar o trabalho por cliente?', 'Sim. Cada cliente tem ficha própria, e projetos, contratos e cobranças ficam ligados a ele.'], ['Meu editor vê o financeiro?', 'Não. A equipe vê tarefas, projetos, fila e agenda, mas não vê valores nem o Financeiro.']],
    cta: 'Organizar minha agência',
  },
  {
    slug: 'mini-agencias', menu: 'Mini agências', menuDesc: 'Para equipes de duas a cinco pessoas.', group: 'agencias', plan: 'creative', kind: 'agency',
    seoTitle: 'fokolab para mini agências — gestão para equipes pequenas',
    seoDesc: 'Gestão de clientes, produção e financeiro para agências pequenas que fazem de tudo um pouco.',
    eyebrow: 'fokolab para mini agências', headline: 'Sua equipe é pequena.\nSuas responsabilidades não.',
    sub: 'Atendimento, roteiro, gravação, edição e cobrança passam pelas mesmas poucas pessoas. O fokolab mostra quem faz o quê, e quando.',
    photo: 'agencia', photo2: 'set',
    pains: ['Você atende, grava, edita e ainda cobra.', 'As tarefas ficam na cabeça de quem está mais ocupado.', 'Proposta enviada some na conversa.', 'Fim do mês chega e a conta não fecha.'],
    examples: [['Pacote mensal · Academia Move', '4 reels e 1 gravação por mês'], ['Evento · Feira de Negócios', 'Cobertura e vídeo resumo'], ['Identidade de conteúdo · Doce Lar', 'Briefing e plano editorial']],
    priorities: ['Tarefas por pessoa e prazo', 'Projetos com etapas', 'Orçamentos com aprovação online', 'Fila de edição por editor', 'Recebido, a receber e despesas', 'Chat interno da equipe'],
    journey: J_AGENCY,
    money: { title: 'Cada real da agência tem nome.', text: 'Saiba quanto entra de cada cliente e quanto sai para manter a equipe.', points: ['Cobranças com link Pix', 'Resultado e previsão do mês', 'Despesas fixas que se repetem'] },
    faq: [['Quantas pessoas posso colocar?', 'O dono e até 2 acessos adicionais de equipe.'], ['Serve se ainda estou começando?', 'Sim. Você pode usar sozinho e adicionar a equipe depois.']],
    cta: 'Organizar minha equipe',
  },
  {
    slug: 'social-media', menu: 'Social media', menuDesc: 'Roteiros, gravações e aprovações por cliente.', group: 'agencias', plan: 'creative', kind: 'agency',
    seoTitle: 'fokolab para social media — gestão de clientes e conteúdo',
    seoDesc: 'Organize clientes, roteiros, gravações, aprovações e cobranças mensais em um só lugar.',
    eyebrow: 'fokolab para social media', headline: 'Você organiza o conteúdo de todo mundo.\nE o seu negócio?',
    sub: 'Calendários, roteiros e aprovações de cada cliente, mais as mensalidades e as cobranças, sem planilhas paralelas.',
    photo: 'agencia', photo2: 'reuniao',
    pains: ['Aprovação de conteúdo perdida no WhatsApp.', 'Roteiros espalhados em documentos soltos.', 'Gravações remarcadas sem registro.', 'Mensalidade atrasada que ninguém cobrou.'],
    examples: [['Gestão mensal · Studio Pilates', '12 posts e 4 reels'], ['Lançamento · Marca de roupas', 'Roteiros e captação'], ['Perfil profissional · Dra. Ana', 'Conteúdo semanal']],
    priorities: ['Roteiros por vídeo, com status', 'Aprovação de vídeos pelo cliente', 'Dias de gravação ligados à agenda', 'Cadastro de clientes', 'Contratos com parcelas', 'Cobrança com QR Code Pix'],
    journey: J_AGENCY,
    money: { title: 'Mensalidade em dia, sem constrangimento.', text: 'Gere a cobrança com QR Code Pix e mande o link pelo WhatsApp em um toque.', points: ['Link de pagamento por cobrança', 'Lembrete visual de atrasos', 'Recebido e a receber do mês'] },
    faq: [['O cliente precisa criar conta para aprovar?', 'Não. Ele recebe um link, assiste e aprova ou pede ajustes.'], ['Consigo cobrar mensalidades?', 'Sim. Contratos geram parcelas que viram cobranças com link Pix.']],
    cta: 'Organizar meus clientes',
  },
  {
    slug: 'produtoras', menu: 'Produtoras', menuDesc: 'Da pré-produção à entrega, com a equipe junto.', group: 'agencias', plan: 'creative', kind: 'agency',
    seoTitle: 'fokolab para produtoras — da pré-produção à entrega',
    seoDesc: 'Briefing, roteiros, dias de gravação, fila de edição, aprovação e financeiro para produtoras audiovisuais.',
    eyebrow: 'fokolab para produtoras', headline: 'Da pré-produção à entrega.\nTudo sob controle.',
    sub: 'Cada produção com briefing, roteiro, diária de gravação, edição e aprovação em sequência. Sem perder nenhuma etapa.',
    photo: 'set', photo2: 'editor',
    pains: ['Diárias de gravação marcadas em lugares diferentes.', 'Versões de vídeo circulando sem controle.', 'Ajustes do cliente chegam por cinco canais.', 'Orçamento aprovado que nunca virou projeto.'],
    examples: [['Filme institucional · Construtora Alfa', '2 diárias e 3 versões'], ['Campanha · Rede de óticas', '6 vídeos e fotos'], ['Documentário curto · ONG Vida', 'Entrevistas e edição']],
    priorities: ['Briefing por projeto', 'Roteiros por vídeo, com status', 'Dias de gravação ligados à agenda', 'Fila de edição por editor', 'Aprovação de vídeos pelo cliente', 'Orçamentos com aprovação online'],
    journey: J_AGENCY,
    money: { title: 'Produção cara pede caixa previsível.', text: 'Contratos com parcelas e despesas da produção no mesmo resumo do mês.', points: ['Parcelas com vencimento editável', 'Despesas de equipe e equipamento', 'Previsão do mês'] },
    faq: [['O orçamento vira projeto?', 'Sim. Depois de aprovado, o orçamento vira projeto com um clique, já com o briefing.'], ['Como o cliente aprova o vídeo?', 'Você cola o link do YouTube, Vimeo ou Drive e manda a página de aprovação.']],
    cta: 'Organizar minhas produções',
  },
  {
    slug: 'videomakers', menu: 'Videomakers', menuDesc: 'Gravações, edições e cobranças sem planilha.', group: 'agencias', plan: 'creative', kind: 'agency',
    seoTitle: 'fokolab para videomakers — mais tempo atrás da câmera',
    seoDesc: 'Agenda de gravações, roteiros, fila de edição, aprovação e cobrança Pix para videomakers.',
    eyebrow: 'fokolab para videomakers', headline: 'Mais tempo atrás da câmera.\nMenos tempo atrás de planilhas.',
    sub: 'Agenda de gravações, edições e aprovações organizadas. E as cobranças saem com QR Code Pix.',
    photo: 'videomaker', photo2: 'editor',
    pains: ['Gravação marcada de cabeça.', 'Vídeo entregue e pagamento esquecido.', 'Cliente pedindo a mesma alteração duas vezes.', 'Agenda cheia, conta vazia.'],
    examples: [['Reels mensais · Hamburgueria Brasa', '4 vídeos por mês'], ['Aftermovie · Festa de 15 anos', 'Captação e edição'], ['Vídeo de produto · Loja Ateliê', 'Diária única']],
    priorities: ['Dias de gravação ligados à agenda', 'Fila de edição por editor', 'Aprovação de vídeos pelo cliente', 'Orçamentos com aprovação online', 'Cobrança com QR Code Pix', 'Meu dia com tarefas e agenda de hoje'],
    journey: J_AGENCY,
    money: { title: 'Gravou, entregou, recebeu.', text: 'Cada trabalho vira uma cobrança com link Pix. Você vê o que já entrou e o que falta receber.', points: ['QR Code Pix por cobrança', 'Recebido e a receber', 'Resultado do mês'] },
    faq: [['Funciona só no celular?', 'Funciona no celular e no computador, pelo navegador.'], ['Trabalho sozinho. Vale a pena?', 'Sim. Você usa sozinho e adiciona alguém só se precisar.']],
    cta: 'Organizar minhas gravações',
  },
  {
    slug: 'fotografos', menu: 'Fotógrafos', menuDesc: 'Ensaios, contratos e entregas organizados.', group: 'foto', plan: 'studio', kind: 'studio',
    seoTitle: 'fokolab para fotógrafos — gestão de ensaios e entregas',
    seoDesc: 'CRM, orçamentos, contratos com parcelas, agenda de ensaios e financeiro para fotógrafos.',
    eyebrow: 'fokolab para fotógrafos', headline: 'Você cuida de cada imagem.\nQuem cuida do seu negócio?',
    sub: 'Do primeiro contato à entrega das fotos: orçamento, contrato, agenda e cobranças em um só lugar.',
    photo: 'estudioPb', photo2: 'estudio',
    pains: ['Orçamento enviado que ninguém acompanhou.', 'Ensaios remarcados sem registro.', 'Parcelas em aberto que você esqueceu.', 'Briefing do cliente perdido na conversa.'],
    examples: [['Ensaio gestante · Carla', 'Estúdio, 2 horas'], ['Retratos corporativos · Clínica Vida', '12 profissionais'], ['Ensaio de família · Os Souza', 'Externo, fim de tarde']],
    priorities: ['CRM com funil de negociações', 'Orçamentos com aprovação online', 'Contratos com parcelas', 'Agenda com cores por tipo de compromisso', 'Briefing por projeto', 'Cobrança com QR Code Pix'],
    journey: J_PHOTO,
    money: { title: 'Cada ensaio, um resultado claro.', text: 'Acompanhe o que entrou, o que ainda falta receber e o que foi gasto no mês.', points: ['Parcelas por contrato', 'Despesas de estúdio e equipamento', 'Atrasos em destaque'] },
    faq: [['Tem galeria de fotos para o cliente escolher?', 'Ainda não. A galeria com seleção pelo cliente está em desenvolvimento. Hoje você entrega por link do seu armazenamento.'], ['O cliente aprova o orçamento online?', 'Sim. Ele recebe um link, vê os itens e aprova com o nome.']],
    cta: 'Organizar meus ensaios',
  },
  {
    slug: 'casamentos', menu: 'Casamentos', menuDesc: 'Do contrato ao grande dia, sem esquecer detalhes.', group: 'foto', plan: 'studio', kind: 'studio',
    seoTitle: 'fokolab para casamentos — gestão para fotógrafos e filmmakers de casamento',
    seoDesc: 'Contratos com parcelas, questionário dos noivos, cronograma do dia e agenda para quem registra casamentos.',
    eyebrow: 'fokolab para casamentos', headline: 'Você registra o grande dia.\nQuem organiza todos os outros?',
    sub: 'Um casamento pode ser fechado hoje e acontecer daqui a dois anos. Entre essas datas, cada detalhe fica guardado.',
    photo: 'casamento', photo2: 'casal',
    pains: ['A mesma data vendida duas vezes.', 'Parcelas dos noivos controladas no caderno.', 'Informações do grande dia espalhadas.', 'Cronograma montado na véspera.'],
    examples: [['Casamento Ana e Pedro', 'Pré-wedding, cerimônia e festa'], ['Elopement · Julia e Rafa', 'Cerimônia íntima no campo'], ['Casamento civil · Bia e Léo', 'Cartório e almoço']],
    priorities: ['Questionário dos noivos', 'Cronograma do dia do casamento', 'Aviso de data de evento já vendida', 'Contratos com parcelas', 'Agenda com cores por tipo de compromisso', 'Cobrança com QR Code Pix'],
    journey: J_STUDIO,
    money: { title: 'Dois anos de parcelas, sem planilha.', text: 'O contrato gera as parcelas no Financeiro. Você sabe quanto falta receber de cada casal.', points: ['Parcelas mensais automáticas', 'Link Pix para cada parcela', 'Previsão de recebimentos'] },
    faq: [['O sistema avisa se a data já foi vendida?', 'Sim. Ao cadastrar um contrato de evento, o fokolab avisa se a data já está ocupada.'], ['Os noivos respondem o questionário?', 'O questionário fica no projeto do casamento para você preencher com os noivos, por reunião ou mensagem.']],
    cta: 'Organizar meus casamentos',
  },
  {
    slug: 'estudios', menu: 'Estúdios de fotografia', menuDesc: 'Agenda de estúdio, equipe e financeiro.', group: 'foto', plan: 'studio', kind: 'studio',
    seoTitle: 'fokolab para estúdios de fotografia — agenda e gestão',
    seoDesc: 'Agenda de ensaios, equipe, contratos, cobranças e financeiro para estúdios de fotografia.',
    eyebrow: 'fokolab para estúdios', headline: 'Uma agenda cheia merece\numa gestão à altura.',
    sub: 'Ensaios, equipe, contratos e cobranças organizados. Você vê o dia inteiro do estúdio em uma tela.',
    photo: 'estudio', photo2: 'estudioPb',
    pains: ['Horários do estúdio controlados em papel.', 'A equipe chega sem saber o que vai fotografar.', 'Cobranças e despesas em lugares diferentes.', 'Nenhuma visão do resultado do mês.'],
    examples: [['Ensaio newborn · Família Lima', 'Estúdio, manhã'], ['Catálogo · Marca de joias', '40 produtos'], ['Headshots · Escritório Prado', '8 pessoas']],
    priorities: ['Agenda com cores por tipo de compromisso', 'Tarefas por pessoa e prazo', 'Contratos com parcelas', 'Recebido, a receber e despesas', 'Chat interno da equipe', 'Valores visíveis só para o dono'],
    journey: J_PHOTO,
    money: { title: 'O estúdio cheio também precisa dar lucro.', text: 'Receitas de ensaios, despesas fixas do espaço e resultado do mês lado a lado.', points: ['Despesas fixas mensais', 'Resultado do mês', 'Cobranças com Pix'] },
    faq: [['Minha equipe vê a agenda?', 'Sim. A equipe vê agenda, tarefas e projetos, mas não vê valores.'], ['Quantos acessos posso ter?', 'O dono e até 2 acessos adicionais de equipe.']],
    cta: 'Organizar meu estúdio',
  },
  {
    slug: 'freelancers', menu: 'Freelancers', menuDesc: 'Seu trabalho organizado, mesmo sozinho.', group: 'outros', plan: 'creative', kind: 'all',
    seoTitle: 'fokolab para freelancers criativos — organize seu trabalho',
    seoDesc: 'Clientes, orçamentos, agenda, projetos e cobranças Pix para freelancers criativos.',
    eyebrow: 'fokolab para freelancers', headline: 'Trabalhar sozinho não significa\nfazer tudo de cabeça.',
    sub: 'Clientes, propostas, agenda e cobranças organizados, para você ter tempo de criar.',
    photo: 'editor', photo2: 'set',
    pains: ['Prazos guardados na memória.', 'Propostas sem acompanhamento.', 'Pagamentos que você precisa lembrar de cobrar.', 'Nenhuma ideia de quanto sobrou no mês.'],
    examples: [['Edição de vídeos · Canal Bem-estar', '4 vídeos por mês'], ['Cobertura de evento · Congresso', 'Fotos e vídeo'], ['Identidade visual · Café Grão', 'Projeto avulso']],
    priorities: ['Meu dia com tarefas e agenda de hoje', 'Orçamentos com aprovação online', 'Projetos com etapas', 'Cobrança com QR Code Pix', 'Recebido, a receber e despesas', 'Funciona no celular e no computador'],
    journey: ['Primeiro contato', 'Orçamento', 'Projeto', 'Produção', 'Aprovação', 'Entrega', 'Cobrança'],
    money: { title: 'Saiba quanto você realmente ganha.', text: 'Receitas e despesas do mês em uma tela, sem precisar de planilha.', points: ['Cobranças com Pix', 'Despesas do mês', 'Resultado'] },
    faq: [['Preciso ter equipe?', 'Não. O plano já inclui o seu acesso. Acessos adicionais são opcionais.'], ['Faço vídeo e fotografia. Qual plano?', 'O One junta os dois módulos por um valor menor que contratar separado.']],
    cta: 'Organizar meu trabalho',
  },
]

export const segmentBySlug = (s?: string | null) => SEGMENTS.find((x) => x.slug === s)

// Opções do seletor "O que você faz?" da home. `seg` aponta para um segmento acima;
// a opção "Faço um pouco de tudo" usa o plano One e a visão integrada.
export const PICKS: { id: string; label: string; seg?: string; plan: Slug }[] = [
  { id: 'agencia', label: 'Agência', seg: 'agencias', plan: 'creative' },
  { id: 'social', label: 'Social media', seg: 'social-media', plan: 'creative' },
  { id: 'audiovisual', label: 'Audiovisual', seg: 'produtoras', plan: 'creative' },
  { id: 'fotografia', label: 'Fotografia', seg: 'fotografos', plan: 'studio' },
  { id: 'casamento', label: 'Casamento', seg: 'casamentos', plan: 'studio' },
  { id: 'estudio', label: 'Estúdio', seg: 'estudios', plan: 'studio' },
  { id: 'freelancer', label: 'Freelancer', seg: 'freelancers', plan: 'creative' },
  { id: 'tudo', label: 'Faço um pouco de tudo', plan: 'one' },
]

// Conteúdo da opção "Faço um pouco de tudo" (sem página própria).
export const ALL_SEGMENT: Segment = {
  slug: '', menu: 'Faço um pouco de tudo', menuDesc: '', group: 'outros', plan: 'one', kind: 'all',
  seoTitle: '', seoDesc: '', eyebrow: 'fokolab One', headline: 'Dois universos.\nUma gestão integrada.',
  sub: 'Produza conteúdo para marcas durante a semana. Registre histórias nos finais de semana. Acompanhe tudo em um único lugar.',
  photo: 'moda', photo2: 'casamento',
  pains: ['Duas agendas que nunca conversam.', 'Casamentos e clientes mensais no mesmo caderno.', 'Equipe dividida sem saber a prioridade.', 'Financeiro de cada operação num lugar diferente.'],
  examples: [['Conteúdo mensal · Loja Ateliê', 'Empresarial'], ['Casamento Ana e Pedro', 'Casamento'], ['Ensaio corporativo · Clínica Vida', 'Fotografia']],
  priorities: ['Agenda com cores por tipo de compromisso', 'Roteiros por vídeo, com status', 'Questionário dos noivos', 'Cronograma do dia do casamento', 'Recebido, a receber e despesas', 'Tarefas por pessoa e prazo'],
  journey: ['Primeiro contato', 'Orçamento', 'Contrato', 'Projeto', 'Gravação ou evento', 'Edição', 'Entrega', 'Cobrança'],
  money: { title: 'Um financeiro para as duas operações.', text: 'Mensalidades de marcas e parcelas de casamentos no mesmo resultado do mês.', points: ['Financeiro consolidado', 'Parcelas e mensalidades', 'Resultado do mês'] },
  faq: [], cta: 'Conhecer o fokolab completo',
}
