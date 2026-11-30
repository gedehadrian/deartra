import { ViewTransition } from 'react'
import { serviceImageUrl } from '../api/services.js'
import { Chip, HalftoneMark } from './print.jsx'

/** Sampul jasa: gambar contoh pertama dari artist, atau motif halftone bila belum ada. */
export default function ServiceMedia({ service, imagePath, className = '' }) {
  const path = imagePath ?? service.image_paths?.[0]
  return (
    <ViewTransition name={`service-media-${service.id}`} default="none" share="service-media">
      <div className={`service-media ${className}`}>
        {path ? (
          <img
            src={serviceImageUrl(path)}
            alt={`Contoh karya untuk ${service.title}`}
            loading="lazy"
            decoding="async"
            className="service-media-img"
          />
        ) : (
          <HalftoneMark />
        )}
        {service.category && <Chip>{service.category}</Chip>}
      </div>
    </ViewTransition>
  )
}
