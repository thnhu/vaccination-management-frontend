import { Link } from 'react-router-dom'
import { Clock, ExternalLink, MapPin, Phone } from 'lucide-react'

/** The fields this block needs — satisfied by FacilityResponse and by VaccineAvailability (mapped). */
export interface FacilityBasics {
  name: string
  address: string
  provinceName?: string | null
  phone?: string | null
  openingHours?: string | null
}

function facilityAddress(f: FacilityBasics): string {
  return [f.address, f.provinceName].filter(Boolean).join(', ')
}

/** Google Maps search link — opens in the visitor's own map app/tab; nothing is sent until they click. */
function mapsUrl(f: FacilityBasics): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${f.name}, ${facilityAddress(f)}`)}`
}

const actionLink = 'inline-flex min-h-11 items-center gap-2 text-base font-semibold text-primary-600 hover:underline'

/**
 * Name, address, opening hours, phone and directions for one facility. `headingLevel` keeps the
 * outline right wherever it is placed (a card on the home page, a row in a grouped list).
 */
export default function FacilityInfo({
  facility: f,
  headingLevel = 3,
  showDirections = true,
  nameTo,
  hideName = false,
}: {
  facility: FacilityBasics
  headingLevel?: 2 | 3 | 4
  showDirections?: boolean
  /** Makes the name a link (e.g. to the facility detail page). */
  nameTo?: string
  /** The page already shows the name as its own heading. */
  hideName?: boolean
}) {
  const Heading = `h${headingLevel}` as const
  return (
    <>
      {!hideName && <Heading className="text-lg font-semibold text-gray-900">{nameTo ? <Link to={nameTo} className="hover:underline">{f.name}</Link> : f.name}</Heading>}
      <p className={`${hideName ? '' : 'mt-2 '}flex gap-2 text-base text-gray-700`}>
        <MapPin size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-gray-500" aria-hidden="true" />
        <span>{facilityAddress(f)}</span>
      </p>
      {f.openingHours && (
        <p className="mt-1 flex gap-2 text-base text-gray-700">
          <Clock size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-gray-500" aria-hidden="true" />
          <span><span className="sr-only">Giờ mở cửa: </span>{f.openingHours}</span>
        </p>
      )}
      <div className="mt-1 flex flex-wrap gap-x-6">
        {f.phone && (
          <a href={`tel:${f.phone}`} className={actionLink} aria-label={`Gọi ${f.name}: ${f.phone}`}>
            <Phone size={20} strokeWidth={1.75} aria-hidden="true" />
            <span className="tabular-nums">{f.phone}</span>
          </a>
        )}
        {showDirections && (
          <a href={mapsUrl(f)} target="_blank" rel="noopener noreferrer" className={actionLink}>
            <ExternalLink size={20} strokeWidth={1.75} aria-hidden="true" />
            Chỉ đường
            <span className="sr-only"> tới {f.name} (mở Google Maps trong tab mới)</span>
          </a>
        )}
      </div>
    </>
  )
}
