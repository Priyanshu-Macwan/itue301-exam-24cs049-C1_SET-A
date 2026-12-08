import { useEffect, useState } from 'react'
import { ArrowRight, PackageOpen, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import ParcelCard from '../components/ParcelCard'
import { apiRequest } from '../api'
import { useAuth } from '../state/AuthContext'

const statusOptions = [
  ['booked', 'Booked'],
  ['in-transit', 'In transit'],
  ['out-for-delivery', 'Out for delivery'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
]

export default function MyParcelsPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [parcels, setParcels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function loadParcels() {
      setLoading(true)
      setError('')
      try {
        const response = await apiRequest('/parcels/my', { token, signal: controller.signal })
        const result = response.parcels ?? response.data?.parcels ?? response.data ?? []
        setParcels(Array.isArray(result) ? result : [])
      } catch (requestError) {
        if (controller.signal.aborted) return
        if (requestError.status === 401) {
          logout()
          navigate('/', { replace: true })
          return
        }
        setError('Unable to load your parcels. Please try again.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadParcels()
    return () => controller.abort()
  }, [token, logout, navigate, reloadKey])

  async function cancelParcel(trackingId) {
    const parcel = parcels.find(item => item.trackingId === trackingId)
    if (!parcel?._id) {
      setError('This parcel is missing its server ID, so it cannot be cancelled.')
      return
    }
    setError('')
    try {
      const response = await apiRequest(`/parcels/${parcel._id}/cancel`, { method: 'PATCH', token })
      const updated = response.parcel ?? response.data?.parcel ?? response.data
      if (!updated || typeof updated !== 'object') throw new Error('The server did not return the updated parcel.')
      setParcels(current => current.map(item => item.trackingId === trackingId ? { ...item, ...updated } : item))
    } catch (requestError) {
      if (requestError.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }
      setError(requestError.message || 'Unable to cancel this parcel. Please try again.')
    }
  }

  const visible = filter === 'all' ? parcels : parcels.filter(parcel => parcel.status === filter)

  return <main className="page-shell parcels-page"><div className="page-heading"><div><span className="eyebrow">YOUR DELIVERIES, ALL IN ONE PLACE</span><h1>My parcels</h1><p>See the latest status of the parcels you’ve sent.</p></div><Link to="/book" className="primary-button heading-button"><Plus size={17} /> Book a parcel</Link></div>
    <div className="parcel-toolbar"><div className="parcel-count">Your parcels <span>{parcels.length}</span></div><label className="filter-control"><span>Filter by status</span><select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All parcels</option>{statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
    {error && <div className="api-message" role="alert">{error}</div>}
    {loading ? <div className="empty-state loading-state" role="status"><span className="loading-spinner" /><h3>Finding your parcels…</h3><p>We’re checking the latest updates.</p></div> : error === 'Unable to load your parcels. Please try again.' && parcels.length === 0 ? <div className="empty-state" role="alert"><span><PackageOpen size={25} /></span><p>{error}</p><button className="retry-button" onClick={() => setReloadKey(key => key + 1)}>Try again</button></div> : visible.length ? <div className="parcels-grid">{visible.map(parcel => <ParcelCard key={parcel._id || parcel.trackingId} {...parcel} onCancel={cancelParcel} />)}</div> : <div className="empty-state"><span><PackageOpen size={25} /></span><h3>{filter === 'all' ? 'No parcels yet' : 'No parcels in this view'}</h3><p>{filter === 'all' ? 'Your bookings will appear here once you send your first parcel.' : 'Choose a different status to see your other parcels.'}</p>{filter === 'all' && <Link to="/book">Book your first parcel <ArrowRight size={14} /></Link>}</div>}
    {!loading && parcels.length > 0 && <div className="help-strip"><span>Parcel status is current as of your latest refresh.</span></div>}
  </main>
}
