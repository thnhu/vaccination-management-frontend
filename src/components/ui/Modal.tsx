import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Accessible modal dialog (DESIGN.md §6, dangerous actions).
 * - Rendered in a portal; the app root is made `inert` while open, so the page behind cannot be
 *   reached by Tab, pointer or screen-reader virtual cursor.
 * - Focus moves in (to `initialFocusId` or the first control), Tab is trapped (also when focus is lost
 *   to <body>), Esc closes, background scroll is locked.
 * - Focus returns to `returnFocusTo` (or whatever had focus when it opened).
 * - Clicking the backdrop does NOT close it: a mis-tap must not discard what was typed. Use Esc or a button.
 */
export default function Modal({
  labelledBy,
  describedBy,
  onClose,
  initialFocusId,
  returnFocusTo,
  children,
}: {
  labelledBy: string
  describedBy?: string
  onClose: () => void
  initialFocusId?: string
  returnFocusTo?: HTMLElement | null
  children: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const opener = returnFocusTo ?? (document.activeElement as HTMLElement | null)
    const panel = panelRef.current
    const target = (initialFocusId && document.getElementById(initialFocusId)) || panel?.querySelector<HTMLElement>(FOCUSABLE)
    target?.focus()

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const root = document.getElementById('root')
    root?.setAttribute('inert', '')

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (!panelRef.current.contains(active)) {
        e.preventDefault()
        first.focus()
      } else if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
      root?.removeAttribute('inert')
      // Only restore focus if the opener is still on the page (it may have been re-rendered away).
      if (opener && document.contains(opener)) opener.focus()
    }
  }, [initialFocusId, returnFocusTo])

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4">
      <div className="absolute inset-0 bg-gray-900/40" aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-overlay focus:outline-none sm:rounded-xl sm:p-6"
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
