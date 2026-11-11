/** Inline field error: icon + text (never colour alone), linked to its input via aria-describedby. */
export default function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-red-700">
      <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true" className="mt-0.5 shrink-0">
        <path d="M10 1.8 19 17.5H1L10 1.8Zm-.9 5.7v5h1.8v-5H9.1Zm0 6.4v1.8h1.8v-1.8H9.1Z" />
      </svg>
      <span>{message}</span>
    </p>
  )
}
