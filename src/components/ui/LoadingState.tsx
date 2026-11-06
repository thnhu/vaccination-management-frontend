export default function LoadingState({ label = 'Đang tải…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="py-8 text-center text-sm text-gray-500">
      {label}
    </div>
  )
}
