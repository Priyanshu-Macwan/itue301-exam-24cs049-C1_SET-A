import { useEffect, useRef, useState } from 'react'
import { ArrowDownRight, ArrowRight, Check, LockKeyhole, MapPin, PackageCheck, Sparkles, Truck } from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../state/AuthContext'
import { mountLandingMotion } from '../animation'
import { apiRequest } from '../api'

function ParcelIllustration() {
  return <svg className="hero-parcel-svg" viewBox="0 0 176 174" fill="none" aria-hidden="true">
    <ellipse cx="89" cy="151" rx="56" ry="11" fill="#14392D" fillOpacity=".12" />
    <path d="m41 58 46-24 48 24-47 27-47-27Z" fill="#E9D7AE" />
    <path d="m41 58 47 27v55L41 113V58Z" fill="#D4B986" />
    <path d="m88 85 47-27v55l-47 27V85Z" fill="#BE9E6C" />
    <path d="m64 46 48 28 13-8-48-28-13 8Z" fill="#F3E5C8" />
    <path d="M82 82v15l12 7V89l-12-7Z" fill="#FAF6E9" />
    <path d="m87 91 3 2v4l-3-2v-4Z" fill="#A7BC72" />
    <path d="m88 34 24 14-13 8-24-14 13-8Z" fill="#F7E8C9" />
    <path d="m86 84 4 2v47l-4-2V84Z" fill="#F2E3C3" />
    <path d="M87 18c-3 5-6 9-6 13a7 7 0 0 0 14 0c0-4-4-9-8-13Z" fill="#A6C96A" />
  </svg>
}

export default function LoginPage({ agentMode = false }) {
  const { token, role, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const pageRef = useRef(null)
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => mountLandingMotion(pageRef.current), [])
  useEffect(() => {
    setMode(location.search.includes('mode=signup') ? 'signup' : 'login')
  }, [location.search])

  if (token && (!agentMode || role === 'agent')) return <Navigate to={agentMode ? '/agent' : (role === 'agent' ? '/agent' : '/book')} replace />

  async function submit(event) {
    event.preventDefault()
    setMessage('')
    setBusy(true)
    try {
      const credentials = { email, password }
      if (mode === 'signup') {
        await apiRequest('/auth/register', { method: 'POST', body: { ...credentials, name, phone } })
        setMode('login')
        setMessage('Account created. Sign in with your new details.')
        return
      }
      const response = await apiRequest('/auth/login', { method: 'POST', body: credentials })
      const data = response.data || response
      const customer = data.customer || data.user || data.account || { name, email, role: data.role || 'customer' }
      if (!data.token) throw new Error('The login response did not include an access token.')
      const accountRole = customer.role || data.role || 'customer'
      if (agentMode && accountRole !== 'agent') throw new Error('This sign-in is for delivery agents. Use a registered agent account.')
      login(customer, data.token, accountRole)
      navigate(accountRole === 'agent' ? '/agent' : '/book')
    } catch (error) {
      setMessage(error.message || 'We could not sign you in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function chooseSignup(event) {
    event?.preventDefault()
    setMode('signup')
    setMessage('')
    window.setTimeout(() => document.getElementById('sign-in')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0)
  }
  function chooseLogin() { setMode('login'); setMessage('') }

  return <main className="home-page" ref={pageRef}>
    <div className="home-grain" aria-hidden="true" />
    <div className="home-container">
      <div className="home-kicker motion-in"><span className="kicker-dot" /> GOOD THINGS, GOING PLACES <span className="kicker-rule" /> SINCE DAY ONE</div>
      <section className="home-hero">
        <div className="home-story motion-in">
          <h1>Across town.<br /><span>Close to <i>heart.</i></span></h1>
          <p className="home-deck">A little something can mean a lot. We make sure it gets there feeling that way.</p>
          <div className="hero-actions"><a className="hero-primary" href="#sign-in" onClick={chooseSignup}>Send something <ArrowDownRight size={17} /></a><span className="hero-note"><span className="note-spark">✳</span> Care in every mile.</span></div>
          <div className="home-stats"><div><strong>BOOK</strong><small>when you’re ready</small></div><div className="stat-line" /><div><strong>TRACK</strong><small>as it moves</small></div><div className="stat-stamp"><span>DELIVER</span><span>WITH CARE</span></div></div>
        </div>

        <div className="journey-scene motion-in" data-motion-scene>
          <div className="scene-sun" /><div className="scene-hill hill-back" /><div className="scene-hill hill-front" />
          <div className="map-grid" />
          <svg className="route-art" viewBox="0 0 720 440" preserveAspectRatio="none" aria-hidden="true">
            <path className="route-shadow" d="M105 309 C174 308 154 158 269 162 S382 291 466 234 535 126 641 126" />
            <path className="route-stroke" d="M105 309 C174 308 154 158 269 162 S382 291 466 234 535 126 641 126" />
            <path className="route-trail" d="M105 309 C174 308 154 158 269 162 S382 291 466 234 535 126 641 126" />
            <circle className="route-orb" r="7"><animateMotion dur="7s" repeatCount="indefinite" path="M105 309 C174 308 154 158 269 162 S382 291 466 234 535 126 641 126" /></circle>
            <circle cx="105" cy="309" r="10" fill="#F6F1DF" stroke="#365D43" strokeWidth="3" />
            <circle cx="641" cy="126" r="10" fill="#D6EC9E" stroke="#365D43" strokeWidth="3" />
          </svg>
          <div className="map-label label-start"><MapPin size={12} /><span>AHMEDABAD</span></div>
          <div className="map-label label-end"><MapPin size={12} /><span>MUMBAI</span></div>
          <div className="scene-orbit orbit-one" /><div className="scene-orbit orbit-two" />
          <div className="parcel-float"><ParcelIllustration /></div>
          <div className="tracking-float"><span className="tracking-icon"><Truck size={16} /></span><div><small>ON THE MOVE</small><strong>Just left the hub</strong></div><span className="pulse-dot" /></div>
          <div className="arrival-float"><span className="arrival-icon"><PackageCheck size={17} /></span><div><strong>Made it!</strong><small>There when it matters.</small></div><span className="arrival-spark">✦</span></div>
          <span className="scene-spark spark-a">✳</span><span className="scene-spark spark-b">✦</span>
          <div className="scene-caption"><span>A little care goes a long way</span></div>
        </div>
      </section>

      <section className="home-bottom">
        <div className="promise-line motion-in"><span className="promise-icon"><Check size={14} /></span><span>Local people.</span><span className="promise-sep">/</span><span>Thoughtful routes.</span><span className="promise-sep">/</span><span>Every parcel, personal.</span></div>
        <div className="signin-card motion-in" id="sign-in">
          <div className="signin-heading"><div><span className="eyebrow">{agentMode ? 'DELIVERY TEAM ACCESS' : mode === 'signup' ? 'A WARM WELCOME' : 'YOUR NEXT DELIVERY'}</span><h2>{agentMode ? 'Welcome back, agent.' : mode === 'signup' ? 'Let’s get acquainted.' : 'Starts right here.'}</h2></div><span className="signin-mark"><Sparkles size={17} /></span></div>
          <form onSubmit={submit} className="new-login-form">
            {mode === 'signup' && <><label htmlFor="login-name">Your name</label><input id="login-name" type="text" placeholder="How should we call you?" value={name} onChange={e => setName(e.target.value)} autoComplete="name" required /></>}
            <label htmlFor="login-email">Email address</label><input id="login-email" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required />
            {mode === 'signup' && <><label htmlFor="login-phone" className="signup-field-label">Phone <span>(optional)</span></label><input id="login-phone" type="tel" placeholder="Your phone number" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" /></>}
            <label htmlFor="login-password" className="password-field-label">Password</label><input id="login-password" type="password" placeholder={mode === 'signup' ? 'Create a password' : 'Your password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={mode === 'signup' ? 8 : undefined} />
            {message && <p className={message.startsWith('Account created') ? 'form-success' : 'form-error'}>{message}</p>}
            <button className="signin-submit" type="submit" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Create my account' : 'Sign in'} <ArrowRight size={17} /></button>
          </form>
          <div className="signin-foot"><span><LockKeyhole size={13} /> {agentMode ? 'Secure agent access' : 'Your details stay yours'}</span>{agentMode ? <button type="button" onClick={() => navigate('/')}>Customer sign in <ArrowRight size={13} /></button> : <button type="button" onClick={mode === 'signup' ? chooseLogin : chooseSignup}>{mode === 'signup' ? 'Already a member? Sign in' : 'New here? Create account'} <ArrowRight size={13} /></button>}</div>
        </div>
      <div className="home-footnote"><span className="footnote-star">✳</span><span>For all the little things<br />that mean a whole lot.</span><a href="#sign-in" onClick={chooseSignup}>Create an account <ArrowRight size={14} /></a></div>
      </section>
      <footer className="home-footer"><span>SWIFTPARCEL © 2025</span><span>MADE WITH CARE, RIGHT HERE <span className="footer-heart">♥</span></span></footer>
    </div>
  </main>
}
