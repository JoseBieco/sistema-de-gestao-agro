"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  TIPOS_COTACAO,
  type CotacaoHistorica,
  type TipoCotacao,
} from "@/lib/types/database";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  RefreshCw,
} from "lucide-react";
import {
  format,
  subMonths,
  subDays,
  subYears,
  startOfDay,
  endOfDay,
  isValid,
} from "date-fns";
import { ptBR } from "date-fns/locale";

interface CotacoesBIProps {
  cotacoes: CotacaoHistorica[];
}

type PeriodoPreset = "7d" | "30d" | "90d" | "6m" | "1y" | "custom";

const PERIODO_OPTIONS: { value: PeriodoPreset; label: string }[] = [
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" },
  { value: "90d", label: "90 dias" },
  { value: "6m", label: "6 meses" },
  { value: "1y", label: "1 ano" },
  { value: "custom", label: "Personalizado" },
];

function parseDateKey(dateKey: string): Date {
  // Usa meio-dia local para evitar recuo de 1 dia em fusos UTC-3 (Brasil)
  return new Date(`${dateKey}T12:00:00`);
}

function toDateKey(dateValue: string | Date): string {
  const d = new Date(dateValue);
  if (!isValid(d)) return "";
  return d.toISOString().split("T")[0];
}

function getUnidadeSuffix(tipo: string): string {
  const unidade = TIPOS_COTACAO[tipo]?.unidade;
  return unidade ? `/${unidade}` : "";
}

export function CotacoesBIClient({ cotacoes }: CotacoesBIProps) {
  const router = useRouter();

  // Tipos disponíveis (baseado nas cotações existentes)
  const tiposDisponiveis = useMemo(() => {
    const tipos = new Set(cotacoes.map((c) => c.produto));
    return Array.from(tipos) as TipoCotacao[];
  }, [cotacoes]);

  // Encontrar a data mais recente usando timestamp numérico (não sort alfabético!)
  const ultimaDataDados = useMemo(() => {
    const timestamps = cotacoes
      .map((c) => new Date(c.data).getTime())
      .filter((t) => !Number.isNaN(t));

    if (timestamps.length === 0) return new Date();
    return new Date(Math.max(...timestamps));
  }, [cotacoes]);

  const [selectedTipos, setSelectedTipos] = useState<TipoCotacao[]>(() => {
    const disponiveis = Array.from(new Set(cotacoes.map((c) => c.produto))) as TipoCotacao[];
    if (disponiveis.includes("boi_gordo")) return ["boi_gordo"];
    return disponiveis.length > 0 ? [disponiveis[0]] : ["boi_gordo"];
  });

  const [periodoPreset, setPeriodoPreset] = useState<PeriodoPreset>("1y");
  const [customDateRange, setCustomDateRange] = useState<{
    start: string;
    end: string;
  }>(() => ({
    start: format(subMonths(ultimaDataDados, 6), "yyyy-MM-dd"),
    end: format(ultimaDataDados, "yyyy-MM-dd"),
  }));

  // Calcula o intervalo de forma segura (sempre start <= end, cobrindo o dia inteiro)
  const dateRange = useMemo(() => {
    if (periodoPreset === "custom") {
      const parsedStart = customDateRange.start
        ? parseDateKey(customDateRange.start)
        : subMonths(ultimaDataDados, 6);
      const parsedEnd = customDateRange.end
        ? parseDateKey(customDateRange.end)
        : ultimaDataDados;

      const validStart = isValid(parsedStart)
        ? parsedStart
        : subMonths(ultimaDataDados, 6);
      const validEnd = isValid(parsedEnd) ? parsedEnd : ultimaDataDados;

      if (validStart.getTime() <= validEnd.getTime()) {
        return { start: startOfDay(validStart), end: endOfDay(validEnd) };
      }
      return { start: startOfDay(validEnd), end: endOfDay(validStart) };
    }

    const end = endOfDay(ultimaDataDados);
    let start: Date;

    switch (periodoPreset) {
      case "7d":
        start = startOfDay(subDays(ultimaDataDados, 7));
        break;
      case "30d":
        start = startOfDay(subDays(ultimaDataDados, 30));
        break;
      case "90d":
        start = startOfDay(subDays(ultimaDataDados, 90));
        break;
      case "6m":
        start = startOfDay(subMonths(ultimaDataDados, 6));
        break;
      case "1y":
        start = startOfDay(subYears(ultimaDataDados, 1));
        break;
      default:
        start = startOfDay(subMonths(ultimaDataDados, 6));
    }

    return { start, end };
  }, [periodoPreset, customDateRange, ultimaDataDados]);

  // Filtrar cotações pelo período e tipos selecionados
  const filteredCotacoes = useMemo(() => {
    const startMs = dateRange.start.getTime();
    const endMs = dateRange.end.getTime();

    return cotacoes.filter((c) => {
      const time = new Date(c.data).getTime();
      if (Number.isNaN(time)) return false;
      const dentroDoIntervalo = time >= startMs && time <= endMs;
      const tipoSelecionado = selectedTipos.includes(c.produto as TipoCotacao);
      return dentroDoIntervalo && tipoSelecionado;
    });
  }, [cotacoes, dateRange, selectedTipos]);

  // Preparar dados para o gráfico (agrupa por dia YYYY-MM-DD)
  const chartData = useMemo(() => {
    const dataMap = new Map<string, Record<string, number | string>>();

    filteredCotacoes.forEach((c) => {
      const dateKey = toDateKey(c.data);
      if (!dateKey) return;
      if (!dataMap.has(dateKey)) {
        dataMap.set(dateKey, { date: dateKey });
      }
      const entry = dataMap.get(dateKey)!;
      entry[c.produto] = Number(c.valor);
    });

    return Array.from(dataMap.values()).sort((a, b) =>
      String(a.date).localeCompare(String(b.date))
    );
  }, [filteredCotacoes]);

  // Calcular estatísticas por tipo
  const estatisticas = useMemo(() => {
    const stats: Record<
      string,
      {
        atual: number;
        anterior: number;
        variacao: number;
        variacaoPercent: number;
        min: number;
        max: number;
        media: number;
      }
    > = {};

    selectedTipos.forEach((tipo) => {
      const cotacoesTipo = filteredCotacoes
        .filter((c) => c.produto === tipo)
        .sort(
          (a, b) => new Date(a.data).getTime() - new Date(b.data).getTime()
        );

      if (cotacoesTipo.length > 0) {
        const valores = cotacoesTipo.map((c) => Number(c.valor));
        const atual = valores[valores.length - 1];
        const anterior =
          valores.length > 1 ? valores[valores.length - 2] : atual;
        const variacao = atual - anterior;
        const variacaoPercent = anterior > 0 ? (variacao / anterior) * 100 : 0;

        stats[tipo] = {
          atual,
          anterior,
          variacao,
          variacaoPercent,
          min: Math.min(...valores),
          max: Math.max(...valores),
          media: valores.reduce((a, b) => a + b, 0) / valores.length,
        };
      }
    });

    return stats;
  }, [filteredCotacoes, selectedTipos]);

  // Toggle tipo selecionado
  const toggleTipo = (tipo: TipoCotacao) => {
    setSelectedTipos((prev) =>
      prev.includes(tipo) ? prev.filter((t) => t !== tipo) : [...prev, tipo]
    );
  };

  // Custom tooltip para o gráfico
  const CustomTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: { dataKey: string; value: number; color: string }[];
    label?: string;
  }) => {
    if (!active || !payload || !label) return null;

    return (
      <div className="min-w-[180px] rounded-lg border bg-card p-3 text-card-foreground shadow-lg">
        <p className="mb-2 text-sm font-medium text-muted-foreground">
          {format(parseDateKey(label), "dd MMM yyyy", { locale: ptBR })}
        </p>
        <div className="space-y-1.5">
          {payload.map((entry) => {
            const tipoConfig = TIPOS_COTACAO[entry.dataKey];
            return (
              <div
                key={entry.dataKey}
                className="flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="text-sm">
                    {tipoConfig?.label || entry.dataKey}
                  </span>
                </div>
                <span className="text-sm font-medium tabular-nums">
                  {formatCurrency(Number(entry.value))}
                  {getUnidadeSuffix(entry.dataKey)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header com filtros */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Análise de Cotações de Mercado
              </CardTitle>
              <CardDescription>
                Compare preços históricos e identifique tendências do mercado
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.refresh()}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Atualizar
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-6 lg:flex-row">
            {/* Seleção de tipos */}
            <div className="flex-1">
              <Label className="mb-3 block text-sm font-medium">
                Tipos de Cotação
              </Label>
              <div className="flex flex-wrap gap-2">
                {tiposDisponiveis.map((tipo) => {
                  const config = TIPOS_COTACAO[tipo];
                  const isSelected = selectedTipos.includes(tipo);
                  return (
                    <button
                      key={tipo}
                      type="button"
                      onClick={() => toggleTipo(tipo)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-3 py-2 transition-all",
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      )}
                    >
                      <div
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: config?.cor || "#888" }}
                      />
                      <span
                        className={cn("text-sm", isSelected && "font-medium")}
                      >
                        {config?.label || tipo}
                      </span>
                      {isSelected && config?.unidade && (
                        <Badge variant="secondary" className="h-5 text-xs">
                          {config.unidade}
                        </Badge>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Seleção de período */}
            <div className="lg:w-[300px]">
              <Label className="mb-3 block text-sm font-medium">Período</Label>
              <div className="flex flex-wrap gap-2">
                {PERIODO_OPTIONS.map((option) => (
                  <Button
                    key={option.value}
                    variant={
                      periodoPreset === option.value ? "default" : "outline"
                    }
                    size="sm"
                    onClick={() => setPeriodoPreset(option.value)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
              {periodoPreset === "custom" && (
                <div className="mt-3 flex gap-2">
                  <div className="flex-1">
                    <Label className="text-xs text-muted-foreground">De</Label>
                    <Input
                      type="date"
                      value={customDateRange.start}
                      onChange={(e) =>
                        setCustomDateRange((prev) => ({
                          ...prev,
                          start: e.target.value,
                        }))
                      }
                      className="h-9"
                    />
                  </div>
                  <div className="flex-1">
                    <Label className="text-xs text-muted-foreground">Até</Label>
                    <Input
                      type="date"
                      value={customDateRange.end}
                      onChange={(e) =>
                        setCustomDateRange((prev) => ({
                          ...prev,
                          end: e.target.value,
                        }))
                      }
                      className="h-9"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cards de estatísticas */}
      {selectedTipos.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {selectedTipos.map((tipo) => {
            const config = TIPOS_COTACAO[tipo];
            const stats = estatisticas[tipo];
            if (!stats) return null;

            const isPositive = stats.variacaoPercent > 0;
            const isNeutral = stats.variacaoPercent === 0;

            return (
              <Card key={tipo} className="relative overflow-hidden">
                <div
                  className="absolute left-0 top-0 h-full w-1"
                  style={{ backgroundColor: config?.cor || "#888" }}
                />
                <CardContent className="p-4 pl-5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      {config?.label || tipo}
                    </span>
                    {config?.unidade && (
                      <Badge variant="outline" className="text-xs">
                        /{config.unidade}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-2xl font-bold tabular-nums">
                        {formatCurrency(stats.atual)}
                      </p>
                      <div className="mt-1 flex items-center gap-1">
                        {isNeutral ? (
                          <Minus className="h-3 w-3 text-muted-foreground" />
                        ) : isPositive ? (
                          <ArrowUpRight className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3 text-red-600 dark:text-red-400" />
                        )}
                        <span
                          className={cn(
                            "text-sm font-medium tabular-nums",
                            isNeutral
                              ? "text-muted-foreground"
                              : isPositive
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-red-600 dark:text-red-400"
                          )}
                        >
                          {isPositive ? "+" : ""}
                          {stats.variacaoPercent.toFixed(2)}%
                        </span>
                        <span className="text-xs text-muted-foreground">
                          vs anterior
                        </span>
                      </div>
                    </div>
                    <div className="text-right text-xs text-muted-foreground tabular-nums">
                      <p>Mín: {formatCurrency(stats.min)}</p>
                      <p>Máx: {formatCurrency(stats.max)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Gráfico principal */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Evolução de Preços</CardTitle>
          <CardDescription>
            {format(dateRange.start, "dd/MM/yyyy", { locale: ptBR })} -{" "}
            {format(dateRange.end, "dd/MM/yyyy", { locale: ptBR })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="flex h-[400px] items-center justify-center text-muted-foreground">
              <div className="text-center">
                <BarChart3 className="mx-auto mb-3 h-12 w-12 opacity-50" />
                <p>Nenhum dado disponível para o período selecionado</p>
                <p className="text-sm">
                  Selecione outros tipos ou ajuste o período
                </p>
              </div>
            </div>
          ) : (
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height={400} minWidth={0}>
                <LineChart
                  data={chartData}
                  margin={{ top: 10, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-muted"
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value) =>
                      format(parseDateKey(String(value)), "dd/MM", {
                        locale: ptBR,
                      })
                    }
                    className="text-xs"
                    tick={{ fill: "var(--muted-foreground)" }}
                  />
                  <YAxis
                    tickFormatter={(value) =>
                      `R$ ${Number(value).toLocaleString("pt-BR")}`
                    }
                    domain={[
                      (dataMin: number) => Math.max(0, Math.floor(dataMin * 0.95)),
                      (dataMax: number) => Math.ceil(dataMax * 1.05),
                    ]}
                    className="text-xs"
                    tick={{ fill: "var(--muted-foreground)" }}
                    width={90}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    formatter={(value) =>
                      TIPOS_COTACAO[value as TipoCotacao]?.label || value
                    }
                  />
                  {selectedTipos.map((tipo) => (
                    <Line
                      key={tipo}
                      type="monotone"
                      dataKey={tipo}
                      stroke={TIPOS_COTACAO[tipo]?.cor || "#888"}
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: TIPOS_COTACAO[tipo]?.cor || "#888" }}
                      activeDot={{ r: 6 }}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabela de dados */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Dados Históricos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="px-2 py-3 text-left font-medium">Data</th>
                    {selectedTipos.map((tipo) => (
                      <th
                        key={tipo}
                        className="px-2 py-3 text-right font-medium"
                      >
                        <div className="flex items-center justify-end gap-2">
                          <div
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: TIPOS_COTACAO[tipo]?.cor || "#888",
                            }}
                          />
                          {TIPOS_COTACAO[tipo]?.label || tipo}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chartData
                    .slice()
                    .reverse()
                    .slice(0, 12)
                    .map((row) => (
                      <tr
                        key={String(row.date)}
                        className="border-b hover:bg-muted/50"
                      >
                        <td className="px-2 py-3 tabular-nums">
                          {format(parseDateKey(String(row.date)), "dd/MM/yyyy", {
                            locale: ptBR,
                          })}
                        </td>
                        {selectedTipos.map((tipo) => (
                          <td
                            key={tipo}
                            className="px-2 py-3 text-right font-medium tabular-nums"
                          >
                            {row[tipo] !== undefined
                              ? `${formatCurrency(Number(row[tipo]))}${getUnidadeSuffix(tipo)}`
                              : "-"}
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
