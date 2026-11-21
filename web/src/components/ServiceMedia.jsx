import { ViewTransition } from 'react'
import { Chip, HalftoneMark } from './print.jsx'

export default function ServiceMedia({ service, className = '' }) {
  // TODO(api): butuh URL gambar portofolio pada jasa agar thumbnail dapat menampilkan karya artist.
  return (
    <ViewTransition name={`service-media-${service.id}`} default="none" share="service-media">
      <div className={`service-media ${className}`}>
        <HalftoneMark />
        {service.category && <Chip>{service.category}</Chip>}
      </div>
    </ViewTransition>
  )
}
