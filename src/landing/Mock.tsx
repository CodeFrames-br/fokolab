// Interfaces demonstrativas do fokolab para a landing page.
// Dados 100% fictícios, isolados do banco. O visual segue as telas reais do sistema.
import type { ReactNode } from 'react'

const C = { business: '#4a5bff', reuniao: '#32ade6', casamento: '#d8c3a0', estudio: '#ff9f0a', outro: '#8e8e93' }

export function Frame({ children, light, active = 'Meu dia', url = 'fokolab.com.br/app' }: { children: ReactNode; light?: boolean; active?: string; url?: string }) {
  const nav: [string, string[]][] = [
    ['Início', ['Meu dia', 'Agenda', 'Notificações']],
    ['Comercial', ['CRM', 'Orçamentos', 'Clientes']],
    ['Produção', ['Projetos', 'Gravações']],
    ['Flow', ['Fila de edição', 'Tarefas']],
    ['Financeiro', ['Financeiro']],
  ]
  return (
    <div className={'mk' + (light ? ' light' : '')} role="img" aria-label={`Demonstração da tela ${active} do fokolab, com dados fictícios`}>
      <div className="mk-chrome" aria-hidden="true"><i /><i /><i /><span>{url}</span></div>
      <div className="mk-body" aria-hidden="true">
        <div className="mk-side">
          <div className="logo">foko<b>lab</b></div>
          {nav.map(([g, items]) => (
            <div key={g}><h6>{g}</h6>{items.map((i) => <a key={i} className={i === active ? 'on' : ''}><i />{i}</a>)}</div>
          ))}
        </div>
        <div className="mk-main">{children}</div>
      </div>
    </div>
  )
}

const ev = (t: string, title: string, c: string, s: string) => (
  <div className="mk-row" key={title}><span className="t">{t}</span><span className="mk-dot" style={{ background: c }} /><span className="g">{title}</span><span className="s">{s}</span></div>
)

export function Overview({ name = 'Marina' }: { name?: string }) {
  return (
    <>
      <div className="mk-title">Bom dia, <b>{name}</b></div>
      <div className="mk-sub">Quinta-feira, 14 de março · Estúdio Aurora</div>
      <div className="mk-stats">
        <div className="mk-stat"><b>6</b><span>Projetos ativos</span></div>
        <div className="mk-stat"><b>3</b><span>Gravações na semana</span></div>
        <div className="mk-stat"><b>5</b><span>Tarefas para hoje</span></div>
        <div className="mk-stat"><b>2</b><span>Mensagens novas</span></div>
      </div>
      <div className="mk-cols">
        <div className="mk-card"><h5>Hoje na agenda</h5>
          {ev('09:00', 'Reunião de briefing · Café Grão', C.reuniao, 'Online')}
          {ev('14:00', 'Captação mensal · Loja Ateliê', C.business, 'Centro')}
          {ev('19:30', 'Ensaio pré-wedding · Ana e Pedro', C.casamento, 'Parque')}
        </div>
        <div className="mk-card"><h5>Minhas tarefas</h5>
          {[['Aprovar roteiro dos 4 reels', true], ['Separar prévia do casamento', false], ['Exportar vídeo institucional', false], ['Confirmar local da gravação', false]].map(([t, ok]) => (
            <div className="mk-row" key={t as string}><span className={'mk-chk' + (ok ? ' ok' : '')} /><span className="g" style={{ textDecoration: ok ? 'line-through' : undefined, opacity: ok ? .55 : 1 }}>{t}</span></div>
          ))}
        </div>
      </div>
      <div className="mk-card mk-hide-sm"><h5>Projetos em andamento</h5>
        {[['Conteúdo de março · Loja Ateliê', 'Empresarial', 3, C.business], ['Casamento Ana e Pedro', 'Casamento', 2, C.casamento], ['Ensaio corporativo · Clínica Vida', 'Outros', 4, C.outro]].map(([n, t, s, c]) => (
          <div className="mk-row" key={n as string}><span className="mk-dot" style={{ background: c as string }} /><span className="g">{n}</span><span className="mk-pill">{t}</span>
            <span className="mk-bar" style={{ width: 90 }}>{[0, 1, 2, 3].map((i) => <i key={i} className={i < (s as number) ? 'on' : ''} />)}</span></div>
        ))}
      </div>
    </>
  )
}

export function Production({ wedding }: { wedding?: boolean }) {
  return (
    <>
      <div className="mk-title">{wedding ? 'Casamento Ana e Pedro' : 'Conteúdo de março'}</div>
      <div className="mk-sub">{wedding ? 'Ana e Pedro · Casamento · entrega 30/06' : 'Loja Ateliê · Empresarial · entrega 28/03'}</div>
      <div className="mk-steps">
        <div><small>✓ Etapa 1</small>Projeto e orçamento</div>
        <div><small>✓ Etapa 2</small>{wedding ? 'Questionário' : 'Briefing'}</div>
        <div className="cur"><small>Etapa 3</small>{wedding ? 'Cronograma do dia' : 'Roteiro'}</div>
        <div><small>Etapa 4</small>Dia de gravação</div>
      </div>
      <div className="mk-card">
        {wedding ? (<>
          <h5>Cronograma do dia</h5>
          {[['08:00', 'Making of da noiva', 'Hotel Jardim'], ['09:30', 'Making of do noivo', 'Casa da família'], ['16:00', 'Cerimônia', 'Capela São José'], ['17:00', 'Fotos com família e padrinhos', 'Jardim'], ['19:30', 'Entrada na festa', 'Salão Villa'], ['21:30', 'Corte do bolo', 'Salão Villa']].map(([t, a, b]) => (
            <div className="mk-row" key={a}><span className="t">{t}</span><span className="g">{a}</span><span className="s">{b}</span></div>
          ))}
        </>) : (<>
          <h5>Roteiros</h5>
          {[['Reels 1 · Bastidores da coleção', 'Reels', 'Aprovado'], ['Reels 2 · Como escolher o tecido', 'Reels', 'Em revisão'], ['Stories · Lançamento sexta', 'Stories', 'Rascunho'], ['Reels 3 · Provador', 'Reels', 'Rascunho']].map(([a, f, s]) => (
            <div className="mk-row" key={a}><span className="g">{a}</span><span className="s">{f}</span><span className="mk-pill">{s}</span></div>
          ))}
        </>)}
      </div>
    </>
  )
}

export function Calendar() {
  const days = Array.from({ length: 28 }, (_, i) => i + 1)
  const evs: Record<number, [string, string][]> = {
    4: [['Captação', C.business]], 6: [['Reunião', C.reuniao]], 9: [['Casamento', C.casamento]], 12: [['Estúdio', C.estudio]],
    14: [['Briefing', C.reuniao], ['Captação', C.business]], 16: [['Casamento', C.casamento]], 19: [['Captação', C.business]], 21: [['Ensaio', C.estudio]], 23: [['Casamento', C.casamento]], 26: [['Reunião', C.reuniao]],
  }
  return (
    <>
      <div className="mk-title">Março</div>
      <div className="mk-cal">
        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => <span key={d} style={{ minHeight: 0, border: 0, color: 'var(--m-mute)', textAlign: 'right' }}>{d}</span>)}
        {days.map((d) => <span key={d} className={d === 14 ? 'today' : ''}><em>{d}</em>{(evs[d] ?? []).map(([t, c]) => <i key={t} style={{ ['--c' as string]: c }}>{t}</i>)}</span>)}
      </div>
      <div className="mk-legend" style={{ flexWrap: 'wrap' }}>
        {[['Captação business', C.business], ['Reunião com cliente', C.reuniao], ['Captação casamento', C.casamento], ['Fotografia em estúdio', C.estudio]].map(([n, c]) => <span key={n}><i style={{ background: c }} />{n}</span>)}
      </div>
    </>
  )
}

export function Team() {
  return (
    <>
      <div className="mk-title">Tarefas</div>
      <div className="mk-cols">
        {[['Lucas · Editor', [['Editar Reels 1', 'Hoje'], ['Cortar trailer Ana e Pedro', 'Sex']]], ['Bia · Fotógrafa', [['Ensaio pré-wedding', 'Hoje'], ['Selecionar fotos Clínica Vida', 'Seg']]]].map(([who, ts]) => (
          <div className="mk-card" key={who as string}><h5>{who as string}</h5>
            {(ts as string[][]).map(([t, d]) => <div className="mk-row" key={t}><span className="mk-chk" /><span className="g">{t}</span><span className="s">{d}</span></div>)}
          </div>
        ))}
      </div>
      <div className="mk-card"><h5>Fala com a equipe</h5>
        <div className="mk-row"><span className="g"><b>Bia:</b> Cheguei no parque, luz perfeita agora.</span><span className="s">18:52</span></div>
        <div className="mk-row"><span className="g"><b>Lucas:</b> Reels 1 exportado, subi na pasta.</span><span className="s">19:10</span></div>
      </div>
    </>
  )
}

export function Commercial() {
  const cols: [string, [string, string][]][] = [
    ['Novo contato', [['Café Grão', 'R$ 2.400'], ['Noivos Julia e Rafa', 'R$ 6.800']]],
    ['Proposta enviada', [['Clínica Vida', 'R$ 3.900'], ['Academia Move', 'R$ 2.100']]],
    ['Negociação', [['Loja Ateliê', 'R$ 4.500']]],
  ]
  return (
    <>
      <div className="mk-title">CRM</div>
      <div className="mk-cols" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {cols.map(([c, items]) => (
          <div className="mk-card" key={c}><h5>{c}</h5>{items.map(([n, v]) => <div className="mk-row" key={n}><span className="g">{n}</span><span className="s">{v}</span></div>)}</div>
        ))}
      </div>
      <div className="mk-card"><h5>Propostas sem retorno há mais de 5 dias</h5>
        <div className="mk-row"><span className="mk-dot" style={{ background: C.estudio }} /><span className="g">Academia Move · enviada há 7 dias</span><span className="mk-pill">Lembrar</span></div>
      </div>
    </>
  )
}

export const FIN: Record<string, { label: string; rev: number; exp: number; rec: number; bars: [string, number, boolean][] }> = {
  mes: { label: 'Este mês', rev: 32500, exp: 14200, rec: 12800, bars: [['Sem 1', 7, false], ['Sem 2', 9, false], ['Sem 3', 8, true], ['Sem 4', 8.5, true]] },
  tri: { label: 'Próximos 3 meses', rev: 91000, exp: 41800, rec: 38600, bars: [['Abr', 30, true], ['Mai', 31, true], ['Jun', 30, true]] },
  sem: { label: 'Próximos 6 meses', rev: 176000, exp: 84300, rec: 61200, bars: [['Abr', 30, true], ['Mai', 31, true], ['Jun', 30, true], ['Jul', 28, true], ['Ago', 29, true], ['Set', 28, true]] },
  ano: { label: 'Este ano', rev: 318000, exp: 151000, rec: 61200, bars: [['Jan', 24, false], ['Fev', 27, false], ['Mar', 32.5, false], ['Abr', 30, true], ['Mai', 31, true], ['Jun', 30, true]] },
}
export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

export function Finance({ period = 'mes' }: { period?: keyof typeof FIN }) {
  const f = FIN[period]
  const max = Math.max(...f.bars.map((b) => b[1]))
  return (
    <>
      <div className="mk-title">Financeiro</div>
      <div className="mk-stats">
        <div className="mk-stat"><b>{brl(f.rev)}</b><span>Faturamento</span></div>
        <div className="mk-stat"><b>{brl(f.exp)}</b><span>Despesas</span></div>
        <div className="mk-stat"><b style={{ color: '#30d158' }}>{brl(f.rev - f.exp)}</b><span>Resultado</span></div>
        <div className="mk-stat"><b>{brl(f.rec)}</b><span>A receber</span></div>
      </div>
      <div className="mk-card">
        <h5>Receitas · {f.label}</h5>
        <div className="mk-bars">{f.bars.map(([l, v, fc]) => <div key={l}><u><i className={fc ? 'fc' : ''} style={{ height: `${(v / max) * 100}%` }} /></u>{l}</div>)}</div>
        <div className="mk-legend" style={{ marginTop: 10 }}><span><i />Realizado</span><span><i className="fc" />Previsto</span></div>
      </div>
    </>
  )
}

export function PhoneToday() {
  return (
    <div className="phone" role="img" aria-label="Demonstração do fokolab no celular, com dados fictícios">
      <div className="mk" aria-hidden="true"><div className="mk-main">
        <div className="mk-title" style={{ fontSize: 20 }}>Olá, <b>Lucas</b></div>
        <div className="mk-sub">Suas tarefas de hoje</div>
        <div className="mk-card">
          {[['Editar Reels 1', '10:00'], ['Cortar trailer Ana e Pedro', '14:00'], ['Revisar legendas', '17:00']].map(([t, h]) => (
            <div className="mk-row" key={t}><span className="mk-chk" /><span className="g">{t}</span><span className="s">{h}</span></div>
          ))}
        </div>
        <div className="mk-card"><h5>Próxima gravação</h5>
          <div className="mk-row"><span className="mk-dot" style={{ background: C.business }} /><span className="g">Captação Loja Ateliê</span><span className="s">Amanhã</span></div>
        </div>
      </div></div>
    </div>
  )
}
