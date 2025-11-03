export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-5 py-8">
      <h2 className="font-medium">{title}</h2>
      <p className="mt-1 max-w-prose text-muted">{text}</p>
    </div>
  )
}
