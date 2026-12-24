import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useSession } from './lib/session'
import Layout from './components/Layout'
import Auth from './pages/Auth'
import { Skeleton } from './components/ui'
import { SEGMENTS } from './config/segments'

const Today = lazy(() => import('./pages/Today'))
const Agenda = lazy(() => import('./pages/Agenda'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Tasks = lazy(() => import('./pages/Tasks'))
const Messages = lazy(() => import('./pages/Messages'))
const Settings = lazy(() => import('./pages/Settings'))
const Projects = lazy(() => import('./pages/Projects'))
const NewProject = lazy(() => import('./pages/Projects').then((m) => ({ default: m.NewProject })))
const Shoots = lazy(() => import('./pages/Projects').then((m) => ({ default: m.Shoots })))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const Clients = lazy(() => import('./pages/Clients'))
const Crm = lazy(() => import('./pages/Crm'))
const Contracts = lazy(() => import('./pages/Contracts'))
const Proposals = lazy(() => import('./pages/Proposals'))
const ProposalEditor = lazy(() => import('./pages/Proposals').then((m) => ({ default: m.ProposalEditor })))
const PublicProposal = lazy(() => import('./pages/Proposals').then((m) => ({ default: m.PublicProposal })))
const EditQueue = lazy(() => import('./pages/Flow').then((m) => ({ default: m.EditQueue })))
const Deliverables = lazy(() => import('./pages/Flow').then((m) => ({ default: m.Deliverables })))
const Files = lazy(() => import('./pages/Flow').then((m) => ({ default: m.Files })))
const PublicApproval = lazy(() => import('./pages/Flow').then((m) => ({ default: m.PublicApproval })))
const Finance = lazy(() => import('./pages/Finance'))
const ContentCalendar = lazy(() => import('./pages/ContentCalendar'))
const Reports = lazy(() => import('./pages/Reports'))
const Subscription = lazy(() => import('./pages/Subscription'))
const PublicCharge = lazy(() => import('./pages/Finance').then((m) => ({ default: m.PublicCharge })))
const Landing = lazy(() => import('./landing/Landing'))
const SegmentPage = lazy(() => import('./landing/SegmentPage'))
const Terms = lazy(() => import('./landing/Legal').then((m) => ({ default: m.Terms })))
const Privacy = lazy(() => import('./landing/Legal').then((m) => ({ default: m.Privacy })))
const Contact = lazy(() => import('./landing/Legal').then((m) => ({ default: m.Contact })))

function Splash() {
  return <div className="gate"><div className="glow" /><div className="gate-brand" style={{ opacity: .9 }}>foko<span>lab</span></div></div>
}

function SystemApp() {
  const { session, ready, loading, org, isOwner } = useSession()
  if (!ready || loading) return <Splash />
  if (!session) return <Navigate to="/login" replace />
  if (!org) return (
    <div className="gate"><div className="glow" /><div className="gate-box stack">
      <div className="gate-brand">foko<span>lab</span></div>
      <p className="gate-lead">Seu acesso não está ligado a nenhum estúdio ativo. Fale com o dono do estúdio.</p>
    </div></div>
  )
  const owner = (el: JSX.Element) => (isOwner ? el : <Navigate to="/app/hoje" replace />)
  return (
    <Suspense fallback={<Skeleton h={90} n={3} />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="hoje" replace />} />
          <Route path="hoje" element={<Suspense fallback={<Skeleton h={90} n={3} />}><Today /></Suspense>} />
          <Route path="agenda" element={<Suspense fallback={<Skeleton h={90} n={3} />}><Agenda /></Suspense>} />
          <Route path="notificacoes" element={<Suspense fallback={<Skeleton />}><Notifications /></Suspense>} />
          <Route path="tarefas" element={<Suspense fallback={<Skeleton />}><Tasks /></Suspense>} />
          <Route path="mensagens" element={<Suspense fallback={<Skeleton />}><Messages /></Suspense>} />
          <Route path="ajustes" element={<Suspense fallback={<Skeleton />}><Settings /></Suspense>} />
          <Route path="projetos" element={<Suspense fallback={<Skeleton h={160} n={2} />}><Projects /></Suspense>} />
          <Route path="projetos/novo" element={<Suspense fallback={<Skeleton />}><NewProject /></Suspense>} />
          <Route path="projetos/:id" element={<Suspense fallback={<Skeleton />}><ProjectDetail /></Suspense>} />
          <Route path="gravacoes" element={<Suspense fallback={<Skeleton />}><Shoots /></Suspense>} />
          <Route path="crm" element={<Suspense fallback={<Skeleton />}><Crm /></Suspense>} />
          <Route path="clientes" element={<Suspense fallback={<Skeleton />}><Clients /></Suspense>} />
          <Route path="contratos" element={<Suspense fallback={<Skeleton />}><Contracts /></Suspense>} />
          <Route path="fila" element={<Suspense fallback={<Skeleton />}><EditQueue /></Suspense>} />
          <Route path="aprovacao" element={<Suspense fallback={<Skeleton />}><Deliverables mode="aprovacao" /></Suspense>} />
          <Route path="entregas" element={<Suspense fallback={<Skeleton />}><Deliverables mode="entregas" /></Suspense>} />
          <Route path="arquivos" element={<Suspense fallback={<Skeleton />}><Files /></Suspense>} />
          <Route path="orcamentos" element={owner(<Suspense fallback={<Skeleton />}><Proposals /></Suspense>)} />
          <Route path="orcamentos/:id" element={owner(<Suspense fallback={<Skeleton />}><ProposalEditor /></Suspense>)} />
          <Route path="financeiro" element={owner(<Suspense fallback={<Skeleton />}><Finance /></Suspense>)} />
          <Route path="assinatura" element={<Suspense fallback={<Skeleton />}><Subscription /></Suspense>} />
          <Route path="relatorios" element={owner(<Suspense fallback={<Skeleton />}><Reports /></Suspense>)} />
          <Route path="calendario" element={<Suspense fallback={<Skeleton />}><ContentCalendar /></Suspense>} />
          <Route path="*" element={<Navigate to="/app/hoje" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

const LEGACY = ['hoje', 'agenda', 'notificacoes', 'tarefas', 'mensagens', 'ajustes', 'projetos', 'gravacoes', 'crm', 'clientes', 'contratos', 'fila', 'aprovacao', 'entregas', 'arquivos', 'orcamentos', 'financeiro']
function Legacy() {
  const loc = useLocation()
  return <Navigate to={'/app' + loc.pathname + loc.search} replace />
}
function PublicAuth({ mode }: { mode: 'entrar' | 'criar' }) {
  const { session, ready } = useSession()
  if (!ready) return <Splash />
  if (session) return <Navigate to="/app/hoje" replace />
  return <Auth mode={mode} />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#000' }} />}><Landing /></Suspense>} />
      {SEGMENTS.map((sg) => <Route key={sg.slug} path={'/' + sg.slug} element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#000' }} />}><SegmentPage /></Suspense>} />)}
      <Route path="/termos-de-uso" element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#000' }} />}><Terms /></Suspense>} />
      <Route path="/politica-de-privacidade" element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#000' }} />}><Privacy /></Suspense>} />
      <Route path="/contato" element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#000' }} />}><Contact /></Suspense>} />
      <Route path="/login" element={<PublicAuth mode="entrar" />} />
      <Route path="/cadastro" element={<PublicAuth mode="criar" />} />
      <Route path="/app/*" element={<SystemApp />} />
      <Route path="/p/:token" element={<Suspense fallback={<div className="public" />}><PublicProposal /></Suspense>} />
      <Route path="/aprovar/:token" element={<Suspense fallback={<div className="public" />}><PublicApproval /></Suspense>} />
      <Route path="/pagar/:token" element={<Suspense fallback={<div className="public" />}><PublicCharge /></Suspense>} />
      {LEGACY.map((k) => <Route key={k} path={`/${k}/*`} element={<Legacy />} />)}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
