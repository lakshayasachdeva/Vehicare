import type { ReactNode } from 'react'

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <title>{`${title} · VehiCare`}</title>
      <h1 className="mb-5 text-2xl font-bold tracking-tight break-words sm:text-3xl">{title}</h1>
      {children}
    </>
  )
}
