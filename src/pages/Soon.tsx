import { Sparkles } from 'lucide-react'
import { PageHead } from '../components/ui'

const SOON: Record<string, { title: string; items: string[] }> = {
  crm: { title: 'CRM', items: ['Funil de negociações, do primeiro contato ao fechado', 'Valor estimado, origem do lead e próximo passo', 'Orçamento aprovado vira projeto com um toque'] },
  orcamentos: { title: 'Orçamentos', items: ['Propostas visuais, como as da Frames', 'Pacotes e serviços com valores editáveis', 'Link para o cliente aprovar'] },
  clientes: { title: 'Clientes', items: ['Ficha com contatos, marca e histórico', 'Projetos, contratos e entregas de cada cliente', 'WhatsApp com mensagem pronta'] },
  contratos: { title: 'Contratos', items: ['Mensais (Conteúdo) e por evento (Casamento)', 'Parcelas com vencimentos editáveis', 'Datas bloqueadas para não vender o mesmo dia duas vezes'] },
  fila: { title: 'Fila de edição', items: ['Fila por editor, com prioridade e prazo', 'Status: na fila, editando, revisão, pronto'] },
  aprovacao: { title: 'Aprovação', items: ['Cliente assiste e aprova ou pede ajuste', 'Comentários no tempo exato do vídeo', 'Galeria de fotos com seleção e limite do pacote'] },
  entregas: { title: 'Entregas', items: ['Entrega final em alta, 4K no vídeo', 'Fotos extras cobradas por Pix e liberadas após o pagamento'] },
  arquivos: { title: 'Arquivos', items: ['Arquivos por cliente e projeto', 'Download dentro do sistema'] },
  financeiro: { title: 'Financeiro', items: ['A mesma experiência do Financeiro do FRAMES OS', 'Cobranças com link Pix', 'A receber, recebido e vencimentos editáveis'] },
}

export default function Soon({ k }: { k: string }) {
  const s = SOON[k]
  return (
    <>
      <PageHead title={s.title} sub={k === 'financeiro' ? 'Visível só para o dono do estúdio.' : undefined} />
      <div className="card" style={{ maxWidth: 620 }}>
        <span className="pill accent"><Sparkles style={{ width: 14, height: 14 }} />Próxima etapa</span>
        <h3 style={{ margin: '16px 0 12px' }}>O que vai ter aqui</h3>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8, color: 'var(--text-2)' }}>{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
      </div>
    </>
  )
}
