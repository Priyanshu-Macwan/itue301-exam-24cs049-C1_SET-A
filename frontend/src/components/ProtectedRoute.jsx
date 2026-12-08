import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../state/AuthContext'

export default function ProtectedRoute() {
  const { token } = useAuth()
  return token ? <Outlet /> : <Navigate to="/" replace />
}
