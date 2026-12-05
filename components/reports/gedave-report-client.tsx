"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeftRight,
  Baby,
  Beef,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Info,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Syringe,
  Users,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils/format";
import {
  buildGedaveReport,
  type GedaveAnimalInput,
  type GedaveAnimalView,
  type GedaveRowSummary,
} from "@/lib/utils/gedave";

interface FazendaInfo {
  nome: string;
  cnpj: string | null;
  ie: string | null;
  endereco: string | null;
  cidade: string | null;
  estado: string | null;
}

interface GedaveReportClientProps {
  fazenda: FazendaInfo | null;
  animais: GedaveAnimalInput[];
}

type CampanhaPreset = "atual" | "maio" | "novembro" | "custom";

function parseDateInput(value: string, fallback: Date): Date {
  if (!value) return fallback;
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export function GedaveReportClient({
  fazenda,
  animais,
}: GedaveReportClientProps) {
  const hoje = useMemo(() => new Date(), []);
  const anoAtual = hoje.getFullYear();

  const [preset, setPreset] = useState<CampanhaPreset>("atual");
  const [anoCampanha, setAnoCampanha] = useState<number>(anoAtual);
  const [customStart, setCustomStart] = useState<string>(() =>
    format(subMonths(hoje, 6), "yyyy-MM-dd")
  );
  const [customEnd, setCustomEnd] = useState<string>(() =>
    format(hoje, "yyyy-MM-dd")
  );

  const [drilldown, setDrilldown] = useState<{
    title: string;
    subtitle: string;
    animais: GedaveAnimalView[];
  } | null>(null);

  const [rulesOpen, setRulesOpen] = useState(false);

  const { periodStart, referenceDate, campanhaLabel } = useMemo(() => {
    if (preset === "maio") {
      return {
        periodStart: new Date(anoCampanha - 1, 11, 1), // 01/12/(ano-1)
        referenceDate: new Date(anoCampanha, 4, 31), // 31/05/ano
        campanhaLabel: `1ª Etapa — Maio/${anoCampanha}`,
      };
    }
    if (preset === "novembro") {
      return {
        periodStart: new Date(anoCampanha, 5, 1), // 01/06/ano
        referenceDate: new Date(anoCampanha, 10, 30), // 30/11/ano
        campanhaLabel: `2ª Etapa — Novembro/${anoCampanha}`,
      };
    }
    if (preset === "custom") {
      const s = parseDateInput(customStart, subMonths(hoje, 6));
      const e = parseDateInput(customEnd, hoje);
      const [start, end] = s.getTime() <= e.getTime() ? [s, e] : [e, s];
      return {
        periodStart: start,
        referenceDate: end,
        campanhaLabel: "Período Personalizado",
      };
    }
    return {
      periodStart: subMonths(hoje, 6),
      referenceDate: hoje,
      campanhaLabel: "Posição Atual (Últimos 6 meses)",
    };
  }, [preset, anoCampanha, customStart, customEnd, hoje]);

  const report = useMemo(
    () => buildGedaveReport(animais, periodStart, referenceDate),
    [animais, periodStart, referenceDate]
  );

  const monthNow = hoje.getMonth() + 1;
  const isCampanhaAtiva = monthNow === 5 || monthNow === 11;

  const hasAlerts =
    report.brucelose.pendentesNaJanela.length > 0 ||
    report.brucelose.riscoBloqueioEvolucao.length > 0 ||
    report.semDataNascimento.length > 0;

  const openRowDrilldown = (row: GedaveRowSummary) => {
    setDrilldown({
      title: `Faixa Etária: ${row.label}`,
      subtitle: `${row.saldoTotal} ${
        row.saldoTotal === 1 ? "animal ativo" : "animais ativos"
      } na data de referência (${format(referenceDate, "dd/MM/yyyy", {
        locale: ptBR,
      })})`,
      animais: row.animaisSaldo,
    });
  };

  function handleCopySummary() {
    const lines = [
      `ESPELHO DECLARAÇÃO DE REBANHO (GEDAVE - BOVINOS)`,
      `Propriedade: ${fazenda?.nome || "Não cadastrada"} | IE: ${fazenda?.ie || "-"} | CNPJ: ${fazenda?.cnpj || "-"}`,
      `Referência: ${campanhaLabel} (${format(periodStart, "dd/MM/yyyy")} a ${format(referenceDate, "dd/MM/yyyy")})`,
      ``,
      `FAIXA ETÁRIA | MACHOS | FÊMEAS | TOTAL | NASC(M/F) | MORTES(M/F) | e-GTA(C/V)`,
      ...report.rows.map(
        (r) =>
          `${r.label.padEnd(18)} | ${String(r.saldoMachos).padStart(6)} | ${String(r.saldoFemeas).padStart(6)} | ${String(r.saldoTotal).padStart(5)} | ${r.nascimentosMachos}/${r.nascimentosFemeas} | ${r.mortesMachos}/${r.mortesFemeas} | ${r.compras}/${r.vendas}`
      ),
      ...(report.semDataRow.saldoTotal > 0
        ? [
            `Sem data nasc.     | ${String(report.semDataRow.saldoMachos).padStart(6)} | ${String(report.semDataRow.saldoFemeas).padStart(6)} | ${String(report.semDataRow.saldoTotal).padStart(5)} | - | - | -`,
          ]
        : []),
      `TOTAL GERAL        | ${String(report.totais.saldoMachos).padStart(6)} | ${String(report.totais.saldoFemeas).padStart(6)} | ${String(report.totais.saldoTotal).padStart(5)} | ${report.totais.nascimentosMachos}/${report.totais.nascimentosFemeas} | ${report.totais.mortesMachos}/${report.totais.mortesFemeas} | ${report.totais.comprasTotal}/${report.totais.vendasTotal}`,
    ];

    navigator.clipboard
      .writeText(lines.join("\n"))
      .then(() => toast.success("Resumo GEDAVE copiado para a área de transferência!"))
      .catch(() => toast.error("Não foi possível copiar o resumo."));
  }

  function handleExportCsv() {
    const escapeCell = (val: unknown) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const headers = [
      "Faixa Etária",
      "Saldo Machos",
      "Saldo Fêmeas",
      "Saldo Total",
      "Nascimentos Machos",
      "Nascimentos Fêmeas",
      "Mortes Machos",
      "Mortes Fêmeas",
      "Compras (e-GTA)",
      "Vendas (e-GTA)",
      "% Rebanho",
    ];

    const allRows =
      report.semDataRow.saldoTotal > 0
        ? [...report.rows, report.semDataRow]
        : report.rows;

    const rows = allRows.map((r) => {
      const pct =
        report.totais.saldoTotal > 0
          ? ((r.saldoTotal / report.totais.saldoTotal) * 100)
              .toFixed(1)
              .replace(".", ",")
          : "0,0";
      return [
        r.label,
        r.saldoMachos,
        r.saldoFemeas,
        r.saldoTotal,
        r.nascimentosMachos,
        r.nascimentosFemeas,
        r.mortesMachos,
        r.mortesFemeas,
        r.compras,
        r.vendas,
        `${pct}%`,
      ];
    });

    rows.push([
      "TOTAL GERAL",
      report.totais.saldoMachos,
      report.totais.saldoFemeas,
      report.totais.saldoTotal,
      report.totais.nascimentosMachos,
      report.totais.nascimentosFemeas,
      report.totais.mortesMachos,
      report.totais.mortesFemeas,
      report.totais.comprasTotal,
      report.totais.vendasTotal,
      "100,0%",
    ]);

    const csv =
      "\uFEFF" +
      [headers, ...rows].map((row) => row.map(escapeCell).join(";")).join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `espelho-gedave-${format(referenceDate, "yyyy-MM-dd")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Espelho GEDAVE exportado em CSV!");
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho Espelho Oficial */}
      <Card className="border-t-4 border-t-primary">
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default" className="font-semibold">
                  GEDAVE • Bovinos
                </Badge>
                <Badge variant="outline">Espelho de Declaração de Rebanho</Badge>
                {isCampanhaAtiva && (
                  <Badge className="bg-amber-500 text-amber-950 hover:bg-amber-500">
                    Campanha de Declaração Aberta ({monthNow === 5 ? "Maio" : "Novembro"})
                  </Badge>
                )}
              </div>
              <CardTitle className="flex items-center gap-2 text-xl sm:text-2xl">
                <Building2 className="h-5 w-5 text-primary" />
                {fazenda?.nome || "Propriedade não configurada"}
              </CardTitle>
              <CardDescription className="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm">
                <span>
                  <strong className="text-foreground">IE:</strong>{" "}
                  {fazenda?.ie || "Não informada"}
                </span>
                <span>
                  <strong className="text-foreground">CNPJ:</strong>{" "}
                  {fazenda?.cnpj || "Não informado"}
                </span>
                <span>
                  <strong className="text-foreground">Município/UF:</strong>{" "}
                  {fazenda?.cidade
                    ? `${fazenda.cidade}/${fazenda.estado || "SP"}`
                    : "Não informado"}
                </span>
                <span>
                  <strong className="text-foreground">Data de corte:</strong>{" "}
                  {format(referenceDate, "dd/MM/yyyy", { locale: ptBR })}
                </span>
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2 print:hidden">
              <Button variant="outline" size="sm" onClick={handleCopySummary}>
                <Copy className="mr-1.5 h-4 w-4" />
                Copiar Resumo
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportCsv}>
                <Download className="mr-1.5 h-4 w-4" />
                Exportar CSV
              </Button>
              <Button size="sm" onClick={() => window.print()}>
                <Printer className="mr-1.5 h-4 w-4" />
                Imprimir Espelho
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Controles de Campanha / Período */}
        <CardContent className="border-t bg-muted/20 pt-4 print:hidden">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Campanha / Período de Apuração
              </Label>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={preset === "atual" ? "default" : "outline"}
                  onClick={() => setPreset("atual")}
                >
                  Posição Atual
                </Button>
                <Button
                  size="sm"
                  variant={preset === "maio" ? "default" : "outline"}
                  onClick={() => setPreset("maio")}
                >
                  <Calendar className="mr-1.5 h-3.5 w-3.5" />
                  1ª Etapa (Maio)
                </Button>
                <Button
                  size="sm"
                  variant={preset === "novembro" ? "default" : "outline"}
                  onClick={() => setPreset("novembro")}
                >
                  <Calendar className="mr-1.5 h-3.5 w-3.5" />
                  2ª Etapa (Novembro)
                </Button>
                <Button
                  size="sm"
                  variant={preset === "custom" ? "default" : "outline"}
                  onClick={() => setPreset("custom")}
                >
                  Personalizado
                </Button>
              </div>
            </div>

            {(preset === "maio" || preset === "novembro") && (
              <div className="flex items-center gap-2">
                <Label htmlFor="ano-campanha" className="text-xs text-muted-foreground">
                  Ano:
                </Label>
                <Input
                  id="ano-campanha"
                  type="number"
                  min={2020}
                  max={anoAtual + 1}
                  value={anoCampanha}
                  onChange={(e) =>
                    setAnoCampanha(Number(e.target.value) || anoAtual)
                  }
                  className="h-9 w-24 tabular-nums"
                />
              </div>
            )}

            {preset === "custom" && (
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <Label htmlFor="gedave-start" className="text-xs text-muted-foreground">
                    Início do período
                  </Label>
                  <Input
                    id="gedave-start"
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="h-9"
                  />
                </div>
                <div>
                  <Label htmlFor="gedave-end" className="text-xs text-muted-foreground">
                    Data de referência
                  </Label>
                  <Input
                    id="gedave-end"
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="h-9"
                  />
                </div>
              </div>
            )}

            <div className="text-xs text-muted-foreground tabular-nums">
              Movimentações apuradas de{" "}
              <strong className="text-foreground">
                {format(periodStart, "dd/MM/yyyy")}
              </strong>{" "}
              até{" "}
              <strong className="text-foreground">
                {format(referenceDate, "dd/MM/yyyy")}
              </strong>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4 KPIs de Resumo */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-xl bg-primary/10 p-3 text-primary">
              <Beef className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                Saldo para Declaração
              </p>
              <p className="text-2xl font-bold tabular-nums">
                {report.totais.saldoTotal}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {report.totais.saldoMachos} M • {report.totais.saldoFemeas} F
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-400">
              <Baby className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                Nascimentos (Lançar em 0–2m)
              </p>
              <p className="text-2xl font-bold tabular-nums">
                {report.totais.nascimentosTotal}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {report.totais.nascimentosMachos} M •{" "}
                {report.totais.nascimentosFemeas} F
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-xl bg-red-500/10 p-3 text-red-600 dark:text-red-400">
              <Skull className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                Mortes / Baixas no Período
              </p>
              <p className="text-2xl font-bold tabular-nums">
                {report.totais.mortesTotal}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {report.totais.mortesMachos} M • {report.totais.mortesFemeas} F
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-xl bg-blue-500/10 p-3 text-blue-600 dark:text-blue-400">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                Trânsito via e-GTA
              </p>
              <p className="text-2xl font-bold tabular-nums">
                +{report.totais.comprasTotal} / -{report.totais.vendasTotal}
              </p>
              <p className="text-xs text-muted-foreground">
                Automático no portal (não lançar)
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Painel de Validação Sanitária (Regra de Bloqueio de Brucelose + Cadastros) */}
      <Card
        className={
          hasAlerts
            ? "border-amber-300 bg-amber-50/50 dark:border-amber-900/60 dark:bg-amber-950/20"
            : "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20"
        }
      >
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-3">
              {hasAlerts ? (
                <div className="mt-0.5 rounded-lg bg-amber-500/15 p-2 text-amber-700 dark:text-amber-400">
                  <ShieldAlert className="h-5 w-5" />
                </div>
              ) : (
                <div className="mt-0.5 rounded-lg bg-emerald-500/15 p-2 text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
              )}

              <div className="space-y-1.5">
                <h3 className="font-semibold text-foreground">
                  {hasAlerts
                    ? "Pontos de Atenção antes de Declarar no GEDAVE"
                    : "Conformidade Sanitária e Cadastral em Dia"}
                </h3>

                {!hasAlerts ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhuma pendência de Brucelose (fêmeas 3 a 8 meses) ou de data
                    de nascimento encontrada para o saldo atual.{" "}
                    {report.totais.saldoTotal === 0
                      ? "Lembre-se: mesmo sem movimentações, confirme o saldo sem alterações nas campanhas de maio e novembro."
                      : `${report.brucelose.vacinadasTotal} fêmea(s) com registro de Brucelose no histórico.`}
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-sm">
                    {report.brucelose.pendentesNaJanela.length > 0 && (
                      <li className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className="border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
                        >
                          Brucelose (3–8m)
                        </Badge>
                        <span>
                          <strong>
                            {report.brucelose.pendentesNaJanela.length}
                          </strong>{" "}
                          fêmea(s) na janela obrigatória de 3 a 8 meses sem registro
                          de vacina contra Brucelose.
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDrilldown({
                              title: "Fêmeas de 3 a 8 meses — Pendentes de Brucelose",
                              subtitle:
                                "Devem receber vacinação lançada por médico veterinário cadastrado antes de evoluir de era.",
                              animais: report.brucelose.pendentesNaJanela,
                            })
                          }
                          className="text-xs font-medium text-primary underline-offset-2 hover:underline print:hidden"
                        >
                          Ver lista
                        </button>
                      </li>
                    )}

                    {report.brucelose.riscoBloqueioEvolucao.length > 0 && (
                      <li className="flex flex-wrap items-center gap-2">
                        <Badge variant="destructive">Bloqueio de Era</Badge>
                        <span>
                          <strong>
                            {report.brucelose.riscoBloqueioEvolucao.length}
                          </strong>{" "}
                          fêmea(s) acima de 8 meses sem registro de Brucelose no
                          sistema (o GEDAVE bloqueia evolução de era sem o atestado).
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDrilldown({
                              title: "Fêmeas acima de 8 meses sem registro de Brucelose",
                              subtitle:
                                "Verifique se a vacinação já foi lançada no portal GEDAVE ou registre a aplicação no módulo de Vacinas.",
                              animais: report.brucelose.riscoBloqueioEvolucao,
                            })
                          }
                          className="text-xs font-medium text-primary underline-offset-2 hover:underline print:hidden"
                        >
                          Ver lista
                        </button>
                      </li>
                    )}

                    {report.semDataNascimento.length > 0 && (
                      <li className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">Cadastro Incompleto</Badge>
                        <span>
                          <strong>{report.semDataNascimento.length}</strong>{" "}
                          animal(is) ativo(s) sem data de nascimento cadastrada.
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDrilldown({
                              title: "Animais sem data de nascimento",
                              subtitle:
                                "Edite a ficha destes animais para incluí-los na faixa etária correta do GEDAVE.",
                              animais: report.semDataNascimento,
                            })
                          }
                          className="text-xs font-medium text-primary underline-offset-2 hover:underline print:hidden"
                        >
                          Corrigir cadastros
                        </button>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex shrink-0 gap-2 print:hidden">
              <Button asChild variant="outline" size="sm">
                <Link href="/vacinas">
                  <Syringe className="mr-1.5 h-4 w-4" />
                  Ir para Vacinas
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela Matricial Oficial GEDAVE */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">
                Quadro de Declaração por Faixa Etária e Sexo
              </CardTitle>
              <CardDescription>
                Clique em qualquer faixa para conferir os brincos individuais que
                compõem o saldo.
              </CardDescription>
            </div>
            <Badge variant="outline" className="w-fit text-xs">
              {campanhaLabel}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div
            role="region"
            aria-label="Quadro GEDAVE por faixa etária e sexo"
            tabIndex={0}
            className="overflow-x-auto rounded-lg border"
          >
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead rowSpan={2} className="min-w-[190px] border-r align-middle font-semibold">
                    Faixa Etária (Bovinos)
                  </TableHead>
                  <TableHead
                    colSpan={3}
                    className="border-r text-center font-semibold text-foreground"
                  >
                    Saldo Atual (Declarar no GEDAVE)
                  </TableHead>
                  <TableHead
                    colSpan={3}
                    className="border-r text-center font-semibold text-foreground"
                  >
                    Movimentação no Período
                  </TableHead>
                  <TableHead rowSpan={2} className="text-right align-middle font-semibold">
                    %
                  </TableHead>
                </TableRow>
                <TableRow className="bg-muted/25">
                  <TableHead className="text-right">Machos</TableHead>
                  <TableHead className="text-right">Fêmeas</TableHead>
                  <TableHead className="border-r text-right font-semibold">
                    Total
                  </TableHead>
                  <TableHead className="text-center">Nasc. (M/F)</TableHead>
                  <TableHead className="text-center">Mortes (M/F)</TableHead>
                  <TableHead className="border-r text-center">
                    e-GTA (C/V)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.rows.map((row) => {
                  const pct =
                    report.totais.saldoTotal > 0
                      ? ((row.saldoTotal / report.totais.saldoTotal) * 100).toFixed(1)
                      : "0.0";
                  const isBruceloseRow = row.faixa === "3_8";

                  return (
                    <TableRow
                      key={row.faixa}
                      onClick={() => openRowDrilldown(row)}
                      className="cursor-pointer transition-colors hover:bg-muted/50"
                    >
                      <TableCell className="border-r font-medium">
                        <div className="flex flex-col gap-0.5">
                          <span className="flex items-center gap-2">
                            {row.label}
                            {isBruceloseRow && (
                              <Badge
                                variant="outline"
                                className="border-amber-300 bg-amber-50 text-[10px] text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              >
                                Brucelose (F)
                              </Badge>
                            )}
                          </span>
                          {row.hint && (
                            <span className="text-[11px] font-normal text-muted-foreground print:hidden">
                              {row.hint}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.saldoMachos}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.saldoFemeas}
                      </TableCell>
                      <TableCell className="border-r text-right font-semibold tabular-nums">
                        {row.saldoTotal}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        {row.nascimentosMachos + row.nascimentosFemeas > 0 ? (
                          <span className="font-medium text-emerald-600 dark:text-emerald-400">
                            {row.nascimentosMachos} / {row.nascimentosFemeas}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        {row.mortesMachos + row.mortesFemeas > 0 ? (
                          <span className="font-medium text-red-600 dark:text-red-400">
                            {row.mortesMachos} / {row.mortesFemeas}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="border-r text-center tabular-nums">
                        {row.compras + row.vendas > 0 ? (
                          <span className="text-xs">
                            <span className="text-blue-600 dark:text-blue-400">
                              +{row.compras}
                            </span>{" "}
                            /{" "}
                            <span className="text-amber-600 dark:text-amber-400">
                              -{row.vendas}
                            </span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground tabular-nums">
                        {pct}%
                      </TableCell>
                    </TableRow>
                  );
                })}

                {report.semDataRow.saldoTotal > 0 && (
                  <TableRow
                    onClick={() => openRowDrilldown(report.semDataRow)}
                    className="cursor-pointer bg-amber-50/60 hover:bg-amber-100/60 dark:bg-amber-950/20 dark:hover:bg-amber-950/40"
                  >
                    <TableCell className="border-r font-medium text-amber-900 dark:text-amber-300">
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4" />
                        Sem data de nascimento
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {report.semDataRow.saldoMachos}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {report.semDataRow.saldoFemeas}
                    </TableCell>
                    <TableCell className="border-r text-right font-semibold tabular-nums">
                      {report.semDataRow.saldoTotal}
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground">—</TableCell>
                    <TableCell className="text-center text-muted-foreground">—</TableCell>
                    <TableCell className="border-r text-center text-muted-foreground">
                      —
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">
                      {report.totais.saldoTotal > 0
                        ? (
                            (report.semDataRow.saldoTotal /
                              report.totais.saldoTotal) *
                            100
                          ).toFixed(1)
                        : "0.0"}
                      %
                    </TableCell>
                  </TableRow>
                )}

                {/* Linha de Totais */}
                <TableRow className="bg-muted/50 font-bold hover:bg-muted/50">
                  <TableCell className="border-r">TOTAL GERAL</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {report.totais.saldoMachos}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {report.totais.saldoFemeas}
                  </TableCell>
                  <TableCell className="border-r text-right text-primary tabular-nums">
                    {report.totais.saldoTotal}
                  </TableCell>
                  <TableCell className="text-center tabular-nums">
                    {report.totais.nascimentosMachos} /{" "}
                    {report.totais.nascimentosFemeas}
                  </TableCell>
                  <TableCell className="text-center tabular-nums">
                    {report.totais.mortesMachos} / {report.totais.mortesFemeas}
                  </TableCell>
                  <TableCell className="border-r text-center tabular-nums">
                    +{report.totais.comprasTotal} / -{report.totais.vendasTotal}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {report.totais.saldoTotal > 0 ? "100.0%" : "0.0%"}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Guia de Regras GEDAVE (Colapsável para consulta rápida) */}
      <Collapsible
        open={rulesOpen}
        onOpenChange={setRulesOpen}
        className="print:hidden"
      >
        <Card>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center justify-between p-5 text-left transition-colors hover:bg-muted/30"
            >
              <div className="flex items-center gap-2.5">
                <Info className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-semibold">
                    Guia Rápido de Lançamento no Portal GEDAVE (SP)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Regras de nascimento, evolução de era, bloqueio de Brucelose,
                    mortalidade e e-GTA
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground transition-transform ${
                  rulesOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="grid gap-3 border-t pt-4 text-sm sm:grid-cols-2">
              <div className="rounded-lg border p-3">
                <p className="font-medium text-foreground">1. Nascimentos</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Lançados exclusivamente na primeira faixa etária (0 a 2 meses),
                  separados por macho e fêmea.
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="font-medium text-foreground">
                  2. Evolução de Era & Bloqueio Sanitário
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Ao atingir a idade limite, transfira o saldo para a faixa seguinte.
                  Fêmeas de 3 a 8 meses exigem vacinação contra Brucelose registrada
                  por veterinário cadastrado antes de avançarem para 9–12 meses.
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="font-medium text-foreground">
                  3. Mortalidade e Consumo Próprio
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Baixas por morte natural/acidental ou abate para consumo na
                  propriedade devem ser descontadas na faixa etária e sexo em que o
                  animal estava na data da baixa.
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="font-medium text-foreground">
                  4. Comercialização (e-GTA) & Confirmação
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Compras, vendas e transferências são atualizadas automaticamente
                  pelas e-GTAs confirmadas. Mesmo sem alterações no semestre,
                  confirme o saldo em <strong>maio</strong> e{" "}
                  <strong>novembro</strong> para evitar bloqueio de GTA e multas.
                </p>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Modal de Drill-down dos animais da faixa */}
      <Dialog
        open={Boolean(drilldown)}
        onOpenChange={(open) => {
          if (!open) setDrilldown(null);
        }}
      >
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              {drilldown?.title}
            </DialogTitle>
            <DialogDescription>{drilldown?.subtitle}</DialogDescription>
          </DialogHeader>

          {drilldown && drilldown.animais.length > 0 ? (
            <div className="divide-y rounded-lg border">
              {drilldown.animais.map((animal) => (
                <div
                  key={animal.id}
                  className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/animais/${animal.id}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {animal.brinco}
                        {animal.nome ? ` — ${animal.nome}` : ""}
                      </Link>
                      <Badge
                        variant={animal.sexo === "M" ? "default" : "secondary"}
                        className="text-[10px]"
                      >
                        {animal.sexo === "M" ? "Macho" : "Fêmea"}
                      </Badge>
                      {animal.sexo === "F" && (
                        <Badge
                          variant="outline"
                          className={
                            animal.brucelose_aplicada
                              ? "border-emerald-300 bg-emerald-50 text-[10px] text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "border-amber-300 bg-amber-50 text-[10px] text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          }
                        >
                          {animal.brucelose_aplicada ? (
                            <span className="inline-flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Brucelose OK
                            </span>
                          ) : (
                            "Sem Brucelose"
                          )}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {animal.raca_nome || "Sem raça"} •{" "}
                      {animal.local_nome || "Sem pasto"} •{" "}
                      {animal.idade_meses !== null
                        ? `${animal.idade_meses} ${
                            animal.idade_meses === 1 ? "mês" : "meses"
                          } (Nasc. ${
                            animal.data_nascimento
                              ? formatDate(animal.data_nascimento)
                              : "-"
                          })`
                        : "Data de nascimento não informada"}
                    </p>
                  </div>

                  <Button asChild variant="outline" size="sm" className="shrink-0">
                    <Link href={`/animais/${animal.id}`}>
                      Ficha
                      <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nenhum animal ativo nesta faixa na data de referência selecionada.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
