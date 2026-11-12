/**
 * Renders the plain-text catalogue fields: each line starting with "- " is a bullet, consecutive
 * bullets form one list, any other line is a paragraph (often a short lead-in like "Trẻ từ 2 tháng:").
 * Plain text only — never HTML — so content entered by an admin cannot inject markup.
 */
export default function RichText({ text, className = '' }: { text: string; className?: string }) {
  const blocks: ({ kind: 'p'; text: string } | { kind: 'ul'; items: string[] })[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('- ')) {
      const last = blocks[blocks.length - 1]
      if (last?.kind === 'ul') last.items.push(line.slice(2))
      else blocks.push({ kind: 'ul', items: [line.slice(2)] })
    } else {
      blocks.push({ kind: 'p', text: line })
    }
  }

  return (
    <div className={`space-y-2 text-base text-gray-700 ${className}`}>
      {blocks.map((b, i) =>
        b.kind === 'p' ? (
          // A paragraph followed by a list reads as that list's lead-in: make it stand out a little.
          <p key={i} className={blocks[i + 1]?.kind === 'ul' ? 'font-semibold text-gray-900' : ''}>{b.text}</p>
        ) : (
          <ul key={i} className="list-disc space-y-1 pl-5 marker:text-gray-500">
            {b.items.map((item, j) => <li key={j}>{item}</li>)}
          </ul>
        ),
      )}
    </div>
  )
}
