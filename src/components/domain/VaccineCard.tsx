import { Link } from 'react-router-dom'
import type { CatalogVaccine } from '@/lib/hooks/useVaccineCatalog'
import { CATEGORY } from '@/components/domain/vaccineCategory'
import { Badge } from '@/components/domain/StatusBadge'
import { formatAgeRange, formatPriceRange } from '@/lib/utils/catalogFormat'

const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700'
const secondaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100'

/**
 * Catalogue card (renders an <li>): name, target group, doses, diseases, origin, age, and the price
 * range over facilities that have it in stock. Price fields are absent with an older BE — then the
 * price line is simply not shown.
 */
export default function VaccineCard({ vaccine }: { vaccine: CatalogVaccine }) {
  const { label, Icon } = CATEGORY[vaccine.category]
  const diseaseNames = vaccine.diseases.map((d) => d.name).join(', ')
  const price = formatPriceRange(vaccine.minPrice, vaccine.maxPrice)
  const age = formatAgeRange(vaccine.minAgeMonths, vaccine.maxAgeMonths)
  const stockKnown = vaccine.availableFacilityCount !== undefined
  const inStock = (vaccine.availableFacilityCount ?? 0) > 0

  return (
    <li className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 lg:p-5">
      <h3 className="text-lg font-semibold text-gray-900">{vaccine.name}</h3>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Badge label={label} tone="info" Icon={Icon} />
        {vaccine.totalDoses > 0 && <span className="text-base text-gray-500">{vaccine.totalDoses} mũi</span>}
        {vaccine.countryOfOrigin && <span className="text-base text-gray-500">· {vaccine.countryOfOrigin}</span>}
      </div>
      {diseaseNames && <p className="mt-3 text-base text-gray-700">Phòng bệnh: {diseaseNames}</p>}
      {age && <p className="mt-1 text-sm text-gray-500">Đối tượng: {age}</p>}

      {stockKnown && (
        <p className="mt-3 text-base">
          {inStock && price ? (
            <>
              <span className="text-gray-500">Giá: </span>
              <span className="font-semibold tabular-nums text-gray-900">{price}</span>
              <span className="block text-sm text-gray-500">Có tại {vaccine.availableFacilityCount} cơ sở</span>
            </>
          ) : (
            <span className="text-gray-500">Tạm hết hàng ở tất cả cơ sở</span>
          )}
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Link to={`/vaccines/${vaccine.id}`} aria-label={`Xem chi tiết ${vaccine.name}`} className={`${secondaryBtn} flex-1`}>
          Xem chi tiết
        </Link>
        <Link to={`/citizen/book?vaccineId=${vaccine.id}`} aria-label={`Đặt lịch tiêm ${vaccine.name}`} className={`${primaryBtn} flex-1`}>
          Đặt lịch
        </Link>
      </div>
    </li>
  )
}
