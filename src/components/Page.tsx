import type { ReactNode } from 'react'

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <title>{`${title} · AutomotivePulse`}</title>
      <h1 className="mb-5 text-2xl break-words font-semibold tracking-tight">{title}</h1>
      {children}
    </>
  )
}
