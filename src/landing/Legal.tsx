// Termos de uso, política de privacidade e contato.
// IMPORTANTE: os textos legais são RASCUNHOS para revisão jurídica. Enquanto DRAFT = true,
// as páginas mostram o aviso de rascunho e ficam fora da indexação (noindex).
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './landing.css'
import { BRAND } from '../config/commercial'
import { Footer, Header, useSeo } from './shared'

const DRAFT = true
const PENDING = (t: string) => <mark className="pend">[a definir: {t}]</mark>

function Shell({ title, path, children }: { title: string; path: string; children: ReactNode }) {
  useSeo({ title: `${title} — fokolab`, description: `${title} do fokolab.`, path })
  useEffect(() => {
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'
    if (DRAFT) document.head.appendChild(m)
    window.scrollTo(0, 0)
    return () => { m.remove() }
  }, [])
  return (
    <div className="lp">
      <Header solidAlways />
      <main className="legal">
        <div className="wrap narrow">
          {DRAFT && path !== '/contato' && <p className="draft" role="note">Rascunho em revisão. Este texto ainda não foi validado juridicamente e não é a versão definitiva.</p>}
          <h1 className="h2">{title}</h1>
          {children}
        </div>
      </main>
      <Footer />
    </div>
  )
}

export function Terms() {
  return (
    <Shell title="Termos de uso" path="/termos-de-uso">
      <p className="upd">Última atualização: {PENDING('data de publicação')}</p>
      <h2>1. Sobre o fokolab</h2>
      <p>O {BRAND.name} é uma plataforma on-line de gestão para profissionais e empresas do mercado criativo, oferecida por {PENDING('razão social e CNPJ do responsável')}.</p>
      <h2>2. Conta e acesso</h2>
      <p>Para usar o fokolab, o responsável pela empresa (dono) cria uma conta com e-mail e senha. O dono pode criar acessos para pessoas da equipe, dentro do limite do plano contratado, e é responsável pelo uso feito por esses acessos. Cada pessoa deve manter a própria senha em sigilo.</p>
      <h2>3. Planos e pagamento</h2>
      <p>Os planos e valores vigentes são os publicados em {BRAND.domain}. As regras de cobrança, renovação, período de teste e reajuste serão descritas aqui: {PENDING('regras de cobrança e renovação')}.</p>
      <h2>4. Cancelamento</h2>
      <p>{PENDING('como cancelar, efeitos do cancelamento e prazo de acesso aos dados')}</p>
      <h2>5. Dados que você cadastra</h2>
      <p>Os dados de clientes, projetos, contratos e finanças cadastrados na plataforma pertencem à empresa que os cadastrou. O fokolab trata essas informações para prestar o serviço, conforme a <Link to="/politica-de-privacidade">Política de privacidade</Link>.</p>
      <h2>6. Uso adequado</h2>
      <p>É proibido usar a plataforma para atividades ilegais, para enviar conteúdo de terceiros sem autorização ou para tentar acessar dados de outras empresas.</p>
      <h2>7. Disponibilidade</h2>
      <p>{PENDING('compromissos de disponibilidade e manutenção, se houver')}</p>
      <h2>8. Contato</h2>
      <p>Dúvidas sobre estes termos podem ser enviadas pela página de <Link to="/contato">contato</Link>.</p>
    </Shell>
  )
}

export function Privacy() {
  return (
    <Shell title="Política de privacidade" path="/politica-de-privacidade">
      <p className="upd">Última atualização: {PENDING('data de publicação')}</p>
      <h2>1. Quem é o controlador</h2>
      <p>{PENDING('razão social, CNPJ e encarregado de dados (DPO)')}</p>
      <h2>2. Dados que coletamos</h2>
      <p>Dados da conta: nome, e-mail, nome da empresa e plano escolhido. Dados de uso que você cadastra na plataforma: clientes, contatos, projetos, agenda, contratos, cobranças, despesas, arquivos e mensagens da equipe.</p>
      <h2>3. Para que usamos</h2>
      <p>Para criar e manter sua conta, prestar o serviço, dar suporte, garantir a segurança e cumprir obrigações legais. Não vendemos dados pessoais.</p>
      <h2>4. Onde os dados ficam</h2>
      <p>Os dados ficam em nuvem, em servidores em São Paulo (Brasil), com acesso por conexão segura (HTTPS). Cada empresa só acessa os próprios dados, por regras de acesso aplicadas no banco de dados.</p>
      <h2>5. Com quem compartilhamos</h2>
      <p>Com fornecedores necessários para operar o serviço, como hospedagem do site e do banco de dados e, quando ativado, o processador de pagamentos. {PENDING('lista final de operadores')}</p>
      <h2>6. Cookies e métricas</h2>
      <p>O site usa armazenamento local do navegador para preferências (como o tema e a área escolhida na página inicial) e para manter você conectado. Não usamos rastreadores de publicidade de terceiros.</p>
      <h2>7. Seus direitos</h2>
      <p>Você pode pedir acesso, correção, portabilidade ou exclusão dos seus dados pessoais, nos termos da Lei Geral de Proteção de Dados (LGPD). Use a página de <Link to="/contato">contato</Link>.</p>
      <h2>8. Retenção</h2>
      <p>{PENDING('por quanto tempo os dados são mantidos após o cancelamento')}</p>
    </Shell>
  )
}

export function Contact() {
  const [st, setSt] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')
  const [f, setF] = useState({ nome: '', email: '', assunto: 'Dúvida sobre os planos', mensagem: '' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSt('sending')
    const body = new URLSearchParams({ 'form-name': 'contato', 'bot-field': (e.currentTarget.elements.namedItem('bot-field') as HTMLInputElement).value, ...f })
    try {
      const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() })
      setSt(r.ok ? 'ok' : 'err')
    } catch { setSt('err') }
  }
  return (
    <Shell title="Fale com o fokolab" path="/contato">
      <p className="lead" style={{ marginTop: 16 }}>Dúvidas sobre planos, sua conta ou parcerias. Respondemos pelo e-mail que você informar.</p>
      {st === 'ok' ? <p className="sent" role="status">Mensagem enviada. Obrigado pelo contato!</p> : (
        <form className="contact" name="contato" method="POST" onSubmit={send}>
          <p hidden><label>Não preencha <input name="bot-field" /></label></p>
          <label>Nome<input required value={f.nome} onChange={set('nome')} autoComplete="name" /></label>
          <label>E-mail<input required type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
          <label>Assunto<select value={f.assunto} onChange={set('assunto')}>{['Dúvida sobre os planos', 'Minha conta', 'Parcerias', 'Outro assunto'].map((a) => <option key={a}>{a}</option>)}</select></label>
          <label>Mensagem<textarea required rows={6} value={f.mensagem} onChange={set('mensagem')} /></label>
          {st === 'err' && <p className="err" role="alert">Não foi possível enviar agora. Tente novamente em alguns minutos.</p>}
          <button className="btn btn-primary" disabled={st === 'sending'}>{st === 'sending' ? 'Enviando…' : 'Enviar mensagem'}</button>
        </form>
      )}
    </Shell>
  )
}
