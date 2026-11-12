import { useEffect } from 'react'

/**
 * Sets <meta name="description"> while the page is mounted and restores the previous value on leave
 * (index.html carries the site-wide default). Pass undefined while the content is still loading.
 * Note: this is client-side only; crawlers that do not run JS see the default.
 */
export function useMetaDescription(text: string | undefined) {
  useEffect(() => {
    if (!text) return
    const el = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!el) return
    const previous = el.content
    el.content = text.replace(/\s+/g, ' ').trim().slice(0, 300)
    return () => { el.content = previous }
  }, [text])
}
