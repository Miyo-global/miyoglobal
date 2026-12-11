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
import { Download } from '@/components/icons'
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
  tick: { fill: 'rgb(var(--stone-600))', fontSize: 12, fontFamily: 'var(--font-mono)' },
}
const TIP = {
  contentStyle: {
    background: 'rgb(var(--white))',
    border: '1px solid rgb(var(--stone-200))',
    borderRadius: 8,
    fontFamily: 'var(--font-sans)',
    fontSize: 13,
  },
  labelStyle: { color: 'rgb(var(--ink))', fontWeight: 600 },
  itemStyle: { color: 'rgb(var(--stone-800))' },
}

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
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-headline text-title-lg text-primary">{title}</h2>
        <div className="flex items-center gap-3 text-body-sm">
          <button className="text-primary underline" onClick={() => setTable((x) => !x)}>
            {table ? 'Chart' : 'Table'}
          </button>
          {csvHref && (
            <a href={csvHref} className="inline-flex items-center gap-1 text-primary underline" download>
              <Download size={14} strokeWidth={1.5} /> CSV
            </a>
          )}
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="py-10 text-center text-body-md text-on-surface">No events in this range.</p>
      ) : table ? (
        <div className="max-h-[300px] overflow-auto">
          <table className="w-full text-body-sm">
            <thead>
              <tr className="text-left text-text-secondary">
                <th className="py-1">{spec.x}</th>
                {spec.series.map((s) => (
                  <th key={s.key} className="py-1 text-right">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-outline">
                  <td className="py-1">{r[spec.x]}</td>
                  {spec.series.map((s) => (
                    <td key={s.key} className="py-1 text-right font-mono">
                      {r[s.key] ?? '-'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ height }} role="img" aria-label={`${title} chart. Use the Table link for the numbers.`}>
          <ResponsiveContainer width="100%" height="100%">
            {spec.kind === 'line' ? (
              <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid stroke="rgb(var(--stone-200))" vertical={false} />
                <XAxis dataKey={spec.x} {...AXIS} minTickGap={24} />
                <YAxis {...AXIS} allowDecimals={false} />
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
                <XAxis type="number" {...AXIS} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey={spec.x}
                  {...AXIS}
                  width={100}
                  tick={{ ...AXIS.tick, fontFamily: 'var(--font-sans)' }}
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
              <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid stroke="rgb(var(--stone-200))" vertical={false} />
                <XAxis dataKey={spec.x} {...AXIS} />
                <YAxis {...AXIS} allowDecimals={false} />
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
      {note && <p className="mt-2 text-body-sm text-text-secondary">{note}</p>}
    </Card>
  )
}
