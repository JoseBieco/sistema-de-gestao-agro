"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils/format";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { ChevronRight, TrendingDown, TrendingUp } from "lucide-react";

export interface MonthlyCashflowPoint {
  month: string;
  receitas: number;
  despesas: number;
}

interface CashflowChartProps {
  data: MonthlyCashflowPoint[];
  totais: {
    receitas: number;
    despesas: number;
    aReceber: number;
    aPagar: number;
  };
}

export function CashflowChart({ data, totais }: CashflowChartProps) {
  const hasAnyMovement = data.some((d) => d.receitas > 0 || d.despesas > 0);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-3">
        <div>
          <CardTitle className="text-base font-semibold">
            Fluxo Financeiro (Últimos 6 meses)
          </CardTitle>
          <CardDescription>
            Receitas de vendas vs. despesas com gado e insumos
          </CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="shrink-0 text-primary">
          <Link href="/relatorios">
            Relatórios
            <ChevronRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        {/* Mini resumo de indicadores */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border bg-muted/20 p-2.5">
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <TrendingUp className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              Receitas (ano)
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatCurrency(totais.receitas)}
            </p>
          </div>
          <div className="rounded-lg border bg-muted/20 p-2.5">
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <TrendingDown className="h-3 w-3 text-red-600 dark:text-red-400" />
              Despesas (ano)
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-red-600 tabular-nums dark:text-red-400">
              {formatCurrency(totais.despesas)}
            </p>
          </div>
          <div className="rounded-lg border bg-muted/20 p-2.5">
            <p className="text-[11px] text-muted-foreground">A Receber</p>
            <p className="mt-0.5 truncate text-sm font-semibold tabular-nums">
              {formatCurrency(totais.aReceber)}
            </p>
          </div>
          <div className="rounded-lg border bg-muted/20 p-2.5">
            <p className="text-[11px] text-muted-foreground">A Pagar</p>
            <p className="mt-0.5 truncate text-sm font-semibold tabular-nums">
              {formatCurrency(totais.aPagar)}
            </p>
          </div>
        </div>

        {/* Gráfico */}
        {hasAnyMovement ? (
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height={230} minWidth={0}>
              <BarChart
                data={data}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  className="stroke-muted"
                />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickFormatter={(v) =>
                    v >= 1000 ? `R$ ${(v / 1000).toFixed(0)}k` : `R$ ${v}`
                  }
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={60}
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.35 }}
                  formatter={(value: number, name: string) => [
                    formatCurrency(Number(value)),
                    name === "receitas" ? "Receitas" : "Despesas",
                  ]}
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    color: "var(--card-foreground)",
                  }}
                />
                <Bar
                  dataKey="receitas"
                  name="receitas"
                  fill="var(--chart-1)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="despesas"
                  name="despesas"
                  fill="var(--chart-4)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-[230px] flex-col items-center justify-center rounded-lg border border-dashed text-center text-muted-foreground">
            <p className="text-sm font-medium text-foreground">
              Sem movimentações nos últimos 6 meses
            </p>
            <p className="mt-1 max-w-xs text-xs">
              Registre compras ou vendas de gado e insumos para acompanhar o
              fluxo mensal aqui.
            </p>
            <div className="mt-3 flex gap-2">
              <Button asChild size="sm" variant="outline">
                <Link href="/vendas/nova">Registrar Venda</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/compras/nova">Registrar Compra</Link>
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
