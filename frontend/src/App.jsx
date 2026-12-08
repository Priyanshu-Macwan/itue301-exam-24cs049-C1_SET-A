import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import NavBar from './components/NavBar'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import BookParcelPage from './pages/BookParcelPage'
import MyParcelsPage from './pages/MyParcelsPage'
import { useAuth } from './state/AuthContext'

const AgentPanel = lazy(() => import('./pages/AgentPanel'))
function AgentRoute() {
  const { token, role } = useAuth()
  if (!token) return <Navigate to="/agent/login" replace />
  if (role !== 'agent') return <Navigate to="/my-parcels" replace />
  return <Suspense fallback={<main className="page-shell"><p className="loading-copy">Loading agent tools…</p></main>}><AgentPanel /></Suspense>
}
export default function App() {
  return <><NavBar /><Routes><Route path="/" element={<LoginPage />} /><Route path="/agent/login" element={<LoginPage agentMode />} /><Route element={<ProtectedRoute />}><Route path="/book" element={<BookParcelPage />} /><Route path="/my-parcels" element={<MyParcelsPage />} /></Route><Route path="/agent" element={<AgentRoute />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></>
}
