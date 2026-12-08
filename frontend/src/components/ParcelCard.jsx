import { MapPin, Package } from 'lucide-react'

const statusColors = {
  booked: 'blue', 'in-transit': 'orange', 'out-for-delivery': 'purple', delivered: 'green', cancelled: 'grey',
}
const statusLabels = { booked: 'Booked', 'in-transit': 'In transit', 'out-for-delivery': 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' }

export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel = () => {} }) {
  return <article className="parcel-card"><div className="parcel-card-top"><div className="parcel-id"><span className="parcel-icon"><Package size={18} /></span><div><span className="eyebrow">TRACKING ID</span><strong>{trackingId}</strong></div></div><span className={`status-pill ${statusColors[status] || 'grey'}`}><span />{statusLabels[status] || status}</span></div>
    <div className="parcel-destination"><MapPin size={15} /><span>Delivering to</span><strong>{destinationCity}</strong></div>
    <div className="parcel-card-bottom"><div className="parcel-facts"><span>{weightKg} kg</span><span className="fact-divider" />{serviceType === 'express' && <span className="express-tag">EXPRESS</span>}<span className="parcel-price">₹{charge}</span></div>
      {status === 'booked' && <button className="cancel-button" onClick={() => onCancel(trackingId)}>Cancel parcel</button>}
    </div>
  </article>
}
