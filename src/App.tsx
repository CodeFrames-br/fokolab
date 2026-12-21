import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useSession } from './lib/session'
import Layout from './components/Layout'
import Auth from './pages/Auth'
import { Skeleton } from './components/ui'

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
const Soon = lazy(() => import('./pages/Soon'))

function Splash() {
  return <div className="gate"><div className="glow" /><div className="gate-brand" style={{ opacity: .9 }}>foko<span>lab</span></div></div>
}

export default function App() {
  const { session, ready, loading, org, isOwner } = useSession()
  if (!ready || loading) return <Splash />
  if (!session) return <Auth />
  if (!org) return (
    <div className="gate"><div className="glow" /><div className="gate-box stack">
      <div className="gate-brand">foko<span>lab</span></div>
      <p className="gate-lead">Seu acesso não está ligado a nenhum estúdio ativo. Fale com o dono do estúdio.</p>
    </div></div>
  )
  const owner = (el: JSX.Element) => (isOwner ? el : <Navigate to="/hoje" replace />)
  return (
    <Suspense fallback={<Skeleton h={90} n={3} />}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/hoje" element={<Suspense fallback={<Skeleton h={90} n={3} />}><Today /></Suspense>} />
          <Route path="/agenda" element={<Suspense fallback={<Skeleton h={90} n={3} />}><Agenda /></Suspense>} />
          <Route path="/notificacoes" element={<Suspense fallback={<Skeleton />}><Notifications /></Suspense>} />
          <Route path="/tarefas" element={<Suspense fallback={<Skeleton />}><Tasks /></Suspense>} />
          <Route path="/mensagens" element={<Suspense fallback={<Skeleton />}><Messages /></Suspense>} />
          <Route path="/ajustes" element={<Suspense fallback={<Skeleton />}><Settings /></Suspense>} />
          <Route path="/projetos" element={<Suspense fallback={<Skeleton h={160} n={2} />}><Projects /></Suspense>} />
          <Route path="/projetos/novo" element={<Suspense fallback={<Skeleton />}><NewProject /></Suspense>} />
          <Route path="/projetos/:id" element={<Suspense fallback={<Skeleton />}><ProjectDetail /></Suspense>} />
          <Route path="/gravacoes" element={<Suspense fallback={<Skeleton />}><Shoots /></Suspense>} />
          {['crm', 'clientes', 'contratos', 'fila', 'aprovacao', 'entregas', 'arquivos'].map((k) => (
            <Route key={k} path={'/' + k} element={<Suspense fallback={<Skeleton />}><Soon k={k} /></Suspense>} />
          ))}
          <Route path="/orcamentos" element={owner(<Suspense fallback={<Skeleton />}><Soon k="orcamentos" /></Suspense>)} />
          <Route path="/financeiro" element={owner(<Suspense fallback={<Skeleton />}><Soon k="financeiro" /></Suspense>)} />
          <Route path="*" element={<Navigate to="/hoje" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
