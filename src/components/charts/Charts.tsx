'use client'

import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartColumn, Download, List } from '@/components/icons'
import { Button, buttonClass } from '@/components/ui/Button'
import { Card } from '@/components/ui/Misc'

export const SERIES = [
  'rgb(var(--navy-900))',
  'rgb(var(--gold-500))',
  'rgb(var(--navy-500))',
  'rgb(var(--stone-400))',
  'rgb(var(--success-text))',
]
const AXIS = {
  stroke: 'rgb(var(--stone-300))',
  tick: { fill: 'rgb(var(--stone-600))', fontSize: 12, fontFamily: 'var(--font-ui)' },
}
const TIP = {
  contentStyle: {
    background: 'rgb(var(--white))',
    border: '1px solid rgb(var(--stone-200))',
    borderRadius: 8,
    fontFamily: 'var(--font-ui)',
    fontSize: 13,
  },
  labelStyle: { color: 'rgb(var(--ink))', fontWeight: 600 },
  itemStyle: { color: 'rgb(var(--stone-800))' },
}

/** Short axis labels so large figures (e.g. 4,40,000) are not clipped: 4.4L, 12K. */
const compact = (n: number) =>
  new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

type Row = Record<string, string | number | null>
export type ChartSpec = {
  kind: 'line' | 'bar' | 'hbar' | 'stack'
  x: string
  series: { key: string; label: string }[]
}

export function ChartCard({
  title,
  rows,
  spec,
  csvHref,
  note,
  height = 260,
}: {
  title: string
  rows: Row[]
  spec: ChartSpec
  csvHref?: string
  note?: string
  height?: number
}) {
  const [table, setTable] = useState(false)
  return (
    <Card>
      <div className="mb-md flex flex-wrap items-center justify-between gap-sm">
        <h2 className="font-heading text-h3 text-primary">{title}</h2>
        <div className="flex items-center gap-xs">
          <Button variant="ghost" size="sm" onClick={() => setTable((x) => !x)}>
            {table ? <ChartColumn aria-hidden /> : <List aria-hidden />}
            {table ? 'Chart' : 'Table'}
            <span className="sr-only"> view of {title}</span>
          </Button>
          {csvHref && (
            <a href={csvHref} className={buttonClass('ghost', 'sm')} download>
              <Download aria-hidden /> CSV
            </a>
          )}
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="py-2xl text-center text-body-md text-text-secondary">No events in this range.</p>
      ) : table ? (
        <div className="max-h-[300px] overflow-auto" tabIndex={0} role="region" aria-label={`${title} table`}>
          <table className="w-full text-body-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="text-left text-label-sm text-text-secondary">
                <th scope="col" className="py-sm font-semibold capitalize">
                  {spec.x}
                </th>
                {spec.series.map((s) => (
                  <th key={s.key} scope="col" className="py-sm text-right font-semibold">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-outline">
                  <td className="py-sm">{r[spec.x]}</td>
                  {spec.series.map((s) => (
                    <td key={s.key} className="tabular py-sm text-right">
                      {r[s.key] ?? '-'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          style={{ height }}
          role="img"
          aria-label={`${title} chart. Use the Table button for the numbers.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            {spec.kind === 'line' ? (
              <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="rgb(var(--stone-200))" vertical={false} />
                <XAxis dataKey={spec.x} {...AXIS} minTickGap={24} />
                <YAxis {...AXIS} allowDecimals={false} tickFormatter={compact} width={56} />
                <Tooltip {...TIP} />
                {spec.series.length > 1 && <Legend wrapperStyle={{ fontSize: 13 }} />}
                {spec.series.map((s, i) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={SERIES[i]}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            ) : spec.kind === 'hbar' ? (
              <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 24 }}>
                <CartesianGrid stroke="rgb(var(--stone-200))" horizontal={false} />
                <XAxis type="number" {...AXIS} allowDecimals={false} tickFormatter={compact} />
                <YAxis
                  type="category"
                  dataKey={spec.x}
                  {...AXIS}
                  width={100}
                  tick={{ ...AXIS.tick, fontFamily: 'var(--font-ui)' }}
                />
                <Tooltip {...TIP} cursor={{ fill: 'rgb(var(--stone-100))' }} />
                {spec.series.map((s, i) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    fill={SERIES[i]}
                    radius={[0, 4, 4, 0]}
                    barSize={18}
                  />
                ))}
              </BarChart>
            ) : (
              <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="rgb(var(--stone-200))" vertical={false} />
                <XAxis dataKey={spec.x} {...AXIS} />
                <YAxis {...AXIS} allowDecimals={false} tickFormatter={compact} width={56} />
                <Tooltip {...TIP} cursor={{ fill: 'rgb(var(--stone-100))' }} />
                {spec.series.length > 1 && <Legend wrapperStyle={{ fontSize: 13 }} />}
                {spec.series.map((s, i) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    fill={SERIES[i]}
                    stackId={spec.kind === 'stack' ? 'a' : undefined}
                    radius={spec.kind === 'stack' ? 0 : [4, 4, 0, 0]}
                    stroke="rgb(var(--white))"
                    strokeWidth={spec.kind === 'stack' ? 2 : 0}
                    maxBarSize={32}
                  />
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
      {note && <p className="mt-sm text-body-sm text-text-secondary">{note}</p>}
    </Card>
  )
}
