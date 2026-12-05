"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"

interface HerdData {
  name: string
  value: number
  color: string
  [key: string]: string | number
}

export function HerdChart({ data }: { data: HerdData[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0)

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-lg font-semibold">Composição do Rebanho</CardTitle>
        {total > 0 && (
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {total} {total === 1 ? "cabeça" : "cabeças"}
          </span>
        )}
      </CardHeader>
      <CardContent>
        <div className="relative flex h-[280px] items-center justify-center">
          {data.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="45%"
                    innerRadius={58}
                    outerRadius={86}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ value }) => `${value}`}
                    labelLine={false}
                  >
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => {
                      const pct = total > 0 ? Math.round((value / total) * 100) : 0
                      return [`${value} (${pct}%)`, name]
                    }}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                      color: "var(--card-foreground)",
                    }}
                    itemStyle={{ color: "var(--card-foreground)" }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    height={40}
                    formatter={(value) => {
                      const entry = data.find((d) => d.name === value)
                      const pct =
                        entry && total > 0
                          ? Math.round((entry.value / total) * 100)
                          : 0
                      return (
                        <span className="text-xs text-foreground">
                          {value} ({pct}%)
                        </span>
                      )
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              {/* Total centralizado no donut */}
              <div className="pointer-events-none absolute top-[45%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                <p className="text-2xl font-bold leading-none tabular-nums">
                  {total}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">ativos</p>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center space-y-3 text-center text-muted-foreground">
              <div className="rounded-full bg-muted p-3">
                <svg
                  className="h-6 w-6 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <p className="text-sm">Seu rebanho está vazio.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
