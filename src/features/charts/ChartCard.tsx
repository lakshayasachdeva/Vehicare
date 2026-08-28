import type { ReactNode } from 'react'

export function ChartCard({
  title,
  text,
  table,
  children,
}: {
  title: string
  text: string
  /** The same numbers as text. Leave out where the chart already prints them all. */
  table?: { columns: string[]; rows: { id: string; cells: string[] }[] }
  children: ReactNode
}) {
  return (
    <figure className="card min-w-0 p-5">
      <figcaption className="mb-4">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted">{text}</p>
      </figcaption>
      {children}
      {table && (
        <details className="mt-2 -mb-3 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium text-accent">
            Show as a table
          </summary>
          <div className="overflow-x-auto">
            <table className="w-full tabular-nums">
              <thead>
                <tr className="text-left text-muted">
                  {table.columns.map((column) => (
                    <th key={column} scope="col" className="py-2 pr-4 font-normal">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map(({ id, cells }) => (
                  <tr key={id} className="border-t border-line">
                    {cells.map((cell, index) => (
                      <td key={table.columns[index]} className="py-2 pr-4 whitespace-nowrap">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  )
}
