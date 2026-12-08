import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Box, LogOut } from 'lucide-react'
import { useAuth } from '../state/AuthContext'

export default function NavBar() {
  const { customer, token, role, logout } = useAuth()
  const navigate = useNavigate()
  const leave = () => { logout(); navigate('/') }
  return <header className="topbar"><Link className="brand" to={token ? '/book' : '/'}><span className="brand-mark"><Box size={19} strokeWidth={2.4} /></span><span>swift<span className="brand-light">parcel</span><i>.</i></span></Link>
    {token ? <nav className="nav-links">{role === 'agent' ? <NavLink to="/agent" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Agent panel</NavLink> : <><NavLink to="/book" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Book a parcel</NavLink><NavLink to="/my-parcels" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>My parcels</NavLink><Link className="nav-link" to="/agent/login">Agent sign in</Link></>}</nav> : <nav className="nav-links guest-links"><Link className="nav-link" to="/?mode=signup">Create account</Link><Link className="nav-link" to="/agent/login">Agent sign in</Link><Link className="nav-signup" to="/#sign-in">Sign in <ArrowUpRight size={15} /></Link></nav>}
    <div className="nav-user">{token && <><span className="avatar">{(customer?.name || 'A').slice(0, 1).toUpperCase()}</span><span className="nav-name">{customer?.name || 'Account'}</span><button className="icon-button" aria-label="Log out" onClick={leave}><LogOut size={17} /></button></>}</div>
  </header>
}
