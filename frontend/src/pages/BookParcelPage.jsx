import { useEffect, useState } from 'react'
import { ArrowRight, Check, Clock3, MapPin, Package, ShieldCheck, Zap } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import { useAuth } from '../state/AuthContext'

export default function BookParcelPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [hubs, setHubs] = useState([])
  const [originHubId, setOriginHubId] = useState('')
  const [hubLoading, setHubLoading] = useState(true)
  const [hubError, setHubError] = useState('')
  const [destinationCity, setDestinationCity] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [serviceType, setServiceType] = useState('standard')
  const [confirmation, setConfirmation] = useState(null)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const estimate = Math.round((50 + 20 * (Number(weightKg) || 0)) * (serviceType === 'express' ? 1.5 : 1))

  useEffect(() => {
    const controller = new AbortController()
    async function loadHubs() {
      setHubLoading(true)
      setHubError('')
      try {
        const response = await apiRequest('/hubs', { signal: controller.signal })
        const result = response.hubs ?? response.data?.hubs ?? response.data ?? []
        const available = (Array.isArray(result) ? result : []).filter(hub => hub.isOperational !== false)
        setHubs(available)
        setOriginHubId(current => current || available[0]?._id || '')
      } catch (error) {
        if (!controller.signal.aborted) setHubError(error.message || 'Unable to load pickup hubs.')
      } finally {
        if (!controller.signal.aborted) setHubLoading(false)
      }
    }
    loadHubs()
    return () => controller.abort()
  }, [])

  async function submit(event) {
    event.preventDefault()
    setFormError('')
    if (!originHubId) { setFormError('Choose an operational pickup hub.'); return }
    if (!destinationCity.trim()) { setFormError('Enter a destination city.'); return }
    if (Number(weightKg) < 0.1 || Number(weightKg) > 30) { setFormError('Parcel weight must be between 0.1 kg and 30 kg.'); return }
    setSubmitting(true)
    try {
      const response = await apiRequest('/parcels', {
        method: 'POST', token,
        body: { originHubId, destinationCity: destinationCity.trim(), weightKg: Number(weightKg), serviceType },
      })
      const parcel = response.parcel ?? response.data?.parcel ?? response.data ?? response
      if (!parcel.trackingId) throw new Error('The booking response did not include a tracking ID.')
      setConfirmation({ ...parcel, destinationCity: parcel.destinationCity || destinationCity.trim(), weightKg: parcel.weightKg || Number(weightKg), serviceType: parcel.serviceType || serviceType })
      setDestinationCity('')
      setWeightKg('')
    } catch (error) {
      if (error.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }
      setFormError(error.message || 'Unable to book this parcel. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const adjustWeight = delta => setWeightKg(current => String(Math.min(30, Math.max(0.1, Math.round(((Number(current) || 0) + delta) * 10) / 10))))
  return <main className="page-shell booking-page"><div className="page-heading"><div><span className="eyebrow">A LITTLE SOMETHING, ON ITS WAY</span><h1>Book a parcel</h1><p>Tell us where it’s going. We’ll take it from here.</p></div><div className="heading-stamp"><Package size={17} /><span>Safe hands<br /><strong>All the way</strong></span></div></div>
    <div className="booking-layout"><section className="form-card"><div className="section-title"><span className="step-number">01</span><div><h2>Where are we sending?</h2><p>Just the essentials, and we’ll handle the rest.</p></div></div>
      <form onSubmit={submit} className="booking-form">
        <label>Pickup hub<span className="input-wrap"><MapPin size={17} /><select required value={originHubId} onChange={event => setOriginHubId(event.target.value)} disabled={hubLoading || !hubs.length}><option value="">{hubLoading ? 'Loading pickup hubs…' : 'Choose a pickup hub'}</option>{hubs.map(hub => <option key={hub._id} value={hub._id}>{hub.name} · {hub.city}</option>)}</select></span><small>Only operational hubs are shown</small></label>
        {hubError && <div className="api-message" role="alert">{hubError}</div>}
        <label>Destination city<span className="input-wrap"><MapPin size={17} /><input className="destination-input" type="text" list="common-cities" autoComplete="off" placeholder="Choose or type a city" value={destinationCity} onChange={event => setDestinationCity(event.target.value)} required maxLength={80} /></span><datalist id="common-cities">{['Ahmedabad','Bengaluru','Chennai','Delhi','Hyderabad','Indore','Jaipur','Kolkata','Mumbai','Pune','Rajkot','Surat','Vadodara'].map(city => <option key={city} value={city} />)}</datalist><small>Choose a suggested city to avoid spelling mistakes</small></label>
        <div className="form-row"><label>Parcel weight<span className="weight-wrap"><button type="button" aria-label="Decrease weight" onClick={() => adjustWeight(-0.1)}>−</button><input type="number" min="0.1" max="30" step="0.1" placeholder="0.0" value={weightKg} onChange={event => setWeightKg(event.target.value)} required /><button type="button" aria-label="Increase weight" onClick={() => adjustWeight(0.1)}>+</button><span>kg</span></span></label><label>Service type<select value={serviceType} onChange={event => setServiceType(event.target.value)}><option value="standard">Standard</option><option value="express">Express</option></select></label></div>
        <div className={`service-choice ${serviceType === 'express' ? 'express-choice' : ''}`}><span className="service-icon">{serviceType === 'express' ? <Zap size={17} /> : <Clock3 size={17} />}</span><div><strong>{serviceType === 'express' ? <>Express delivery <b>PRIORITY</b></> : 'Standard delivery'}</strong><span>{serviceType === 'express' ? 'Priority handling for your parcel' : 'Reliable delivery at our standard rate'}</span></div><span className="choice-check"><Check size={13} /></span></div>
        <div className="estimate-row"><div><span>Estimated charge</span><small>Final price, no surprises</small></div><strong>₹{estimate}</strong></div>
        {formError && <div className="api-message" role="alert">{formError}</div>}
        <button className="primary-button full-button" type="submit" disabled={submitting || hubLoading || !hubs.length}>{submitting ? 'Booking your parcel…' : 'Book this parcel'} <ArrowRight size={17} /></button><p className="form-footnote"><ShieldCheck size={14} /> Your parcel is protected from pickup to delivery</p>
      </form></section>
      <aside className="booking-aside"><div className="aside-art"><div className="sun-disc" /><div className="route-line" /><div className="art-pin pin-one"><MapPin size={17} /></div><div className="art-pin pin-two"><MapPin size={17} /></div><div className="art-package"><Package size={44} strokeWidth={1.4} /></div><span className="floating-star">✳</span></div><div className="aside-copy"><span className="eyebrow">THE SWIFTPARCEL PROMISE</span><h3>Every delivery<br />has a little care in it.</h3><p>Follow your parcel’s journey from the pickup hub to the destination city.</p><div className="promise-list"><span><Check size={15} /> Tracked at every step</span><span><Check size={15} /> Handled with care</span><span><Check size={15} /> Charge calculated up front</span></div></div></aside></div>
    {confirmation && <div className="confirmation-overlay"><div className="confirmation-card"><button className="close-button" aria-label="Close booking confirmation" onClick={() => setConfirmation(null)}>×</button><span className="success-mark"><Check size={26} /></span><span className="eyebrow">READY FOR ITS JOURNEY</span><h2>Parcel booked!</h2><p>Your parcel to {confirmation.destinationCity} is booked.</p><div className="booking-reference"><span>TRACKING ID</span><strong>{confirmation.trackingId}</strong><small>Keep this ID to follow your parcel.</small></div><button className="primary-button full-button" onClick={() => setConfirmation(null)}>Done <Check size={16} /></button></div></div>}
  </main>
}
