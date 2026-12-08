import { createContext, useContext, useMemo, useState } from 'react'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('swiftparcel-session'))
      if (saved?.token === 'demo-session-token') {
        localStorage.removeItem('swiftparcel-session')
        return { customer: null, token: null, role: null }
      }
      return saved || { customer: null, token: null, role: null }
    }
    catch { return { customer: null, token: null, role: null } }
  })
  const login = (customer, token, role = 'customer') => {
    const next = { customer, token, role }
    setSession(next)
    localStorage.setItem('swiftparcel-session', JSON.stringify(next))
  }
  const logout = () => {
    setSession({ customer: null, token: null, role: null })
    localStorage.removeItem('swiftparcel-session')
  }
  const value = useMemo(() => ({ ...session, login, logout }), [session])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
