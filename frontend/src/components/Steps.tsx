/** Small "where am I" indicator. `current` is zero-based. */
export function Steps({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="steps">
      {labels.map((label, i) => (
        <li key={label} className={i < current ? 'done' : i === current ? 'now' : ''} aria-current={i === current ? 'step' : undefined}>
          <span>{i < current ? '✓' : i + 1}</span>{label}
        </li>
      ))}
    </ol>
  )
}
