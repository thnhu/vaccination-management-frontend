import type { ReactNode } from 'react'

/**
 * One group inside a single form card (DESIGN.md §10). Semantically a fieldset/legend, but visually
 * just a heading with a rule — not a separate card. The legend is floated so it sits inside the card
 * instead of straddling a border. `cols` = fields per row from `lg`; wrap a field in
 * `<div className="lg:col-span-full">` to make it span the whole row.
 */
export default function FormSection({
  title, cols = 2, children,
}: {
  title: string
  cols?: 2 | 3
  children: ReactNode
}) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="float-left mb-4 w-full border-b border-gray-200 pb-2 text-lg font-semibold text-gray-900">
        {title}
      </legend>
      <div className={`clear-both grid grid-cols-1 gap-x-6 gap-y-5 ${cols === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
        {children}
      </div>
    </fieldset>
  )
}
