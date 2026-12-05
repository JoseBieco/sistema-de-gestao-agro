import Link from "next/link";
import { format, subMonths, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AppShell } from "@/components/layout/app-shell";
import { StatsCard } from "@/components/dashboard/stats-card";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import {
  CashflowChart,
  type MonthlyCashflowPoint,
} from "@/components/dashboard/cashflow-chart";
import {
  PastureOccupancyCard,
  type PastureOverviewItem,
} from "@/components/dashboard/pasture-occupancy";
import {
  UpcomingInstallments,
  type DashboardInstallmentItem,
} from "@/components/dashboard/upcoming-installments";
import {
  SanitaryAndHerdCard,
  type DashboardVaccineItem,
} from "@/components/dashboard/sanitary-and-herd";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  ArrowLeftRight,
  Beef,
  Building2,
  CheckCircle2,
  MapPin,
  Plus,
  Receipt,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils/format";
import { TIPOS_COTACAO } from "@/lib/types/database";
import { classifyGedaveFaixa, GEDAVE_FAIXAS } from "@/lib/utils/gedave";

export default async function DashboardPage() {
  const hoje = new Date();
  const inicioHoje = new Date(hoje);
  inicioHoje.setHours(0, 0, 0, 0);

  const startOfYear = new Date(hoje.getFullYear(), 0, 1);
  const sixMonthsAgo = startOfMonth(subMonths(hoje, 5));
  const next30Days = new Date(inicioHoje);
  next30Days.setDate(next30Days.getDate() + 30);

  const [
    fazenda,
    animaisAtivos,
    locais,
    transacoesAno,
    comprasInsumoAno,
    parcelasGadoPendentes,
    parcelasInsumoPendentes,
    vacinasPendentesList,
    entregasAtrasadasCount,
    partosProximosCount,
    cotacoesRecentes,
  ] = await Promise.all([
    prisma.fazenda.findFirst({ orderBy: { created_at: "asc" } }),
    prisma.animal.findMany({
      where: { status: "ATIVO" },
      select: {
        id: true,
        sexo: true,
        data_nascimento: true,
        peso_atual: true,
        local_id: true,
      },
    }),
    prisma.local.findMany({ orderBy: { nome: "asc" } }),
    prisma.transacao.findMany({
      where: { data_negociacao: { gte: startOfYear } },
      select: { tipo: true, valor_total: true, data_negociacao: true },
    }),
    prisma.insumoCompra.findMany({
      where: {
        data_solicitacao: { gte: startOfYear },
        status_entrega: { not: "CANCELADO" },
      },
      select: { valor_total: true, data_solicitacao: true },
    }),
    prisma.parcela.findMany({
      where: { status: { in: ["pendente", "atrasado"] } },
      include: {
        transacao: {
          select: {
            id: true,
            tipo: true,
            parceiro: { select: { nome: true } },
          },
        },
      },
      orderBy: { data_vencimento: "asc" },
    }),
    prisma.insumoParcela.findMany({
      where: { status: { in: ["PENDENTE", "ATRASADO"] } },
      include: {
        compra: {
          select: {
            id: true,
            parceiro: { select: { nome: true } },
          },
        },
      },
      orderBy: { data_vencimento: "asc" },
    }),
    prisma.agendaVacina.findMany({
      where: { status: "pendente" },
      include: {
        animal: { select: { id: true, brinco: true, nome: true } },
        tipo_vacina: { select: { nome: true } },
      },
      orderBy: { data_prevista: "asc" },
      take: 6,
    }),
    prisma.insumoCompra.count({
      where: {
        status_entrega: { in: ["PENDENTE", "PARCIALMENTE_ENTREGUE"] },
        data_prevista_entrega: { lt: inicioHoje },
      },
    }),
    prisma.cicloReprodutivo.count({
      where: {
        ativo: true,
        status: "prenha",
        data_prevista_parto: { gte: inicioHoje, lte: next30Days },
      },
    }),
    prisma.cotacaoHistorica.findMany({
      orderBy: { data: "desc" },
      take: 15,
    }),
  ]);

  // 1) Última cotação de cada commodity (boi_gordo, milho, soja)
  const latestQuotesMap = new Map<
    string,
    { produto: string; valor: number; label: string; unidade: string; cor: string }
  >();
  for (const c of cotacoesRecentes) {
    if (!latestQuotesMap.has(c.produto)) {
      const cfg = TIPOS_COTACAO[c.produto];
      latestQuotesMap.set(c.produto, {
        produto: c.produto,
        valor: Number(c.valor),
        label: cfg?.label || c.produto,
        unidade: cfg?.unidade || c.unidade_medida || "",
        cor: cfg?.cor || "#22c55e",
      });
    }
  }
  const latestQuotes = ["boi_gordo", "milho", "soja"]
    .map((key) => latestQuotesMap.get(key))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  // 2) Rebanho + Pastos + Faixas GEDAVE
  const totalRebanho = animaisAtivos.length;
  let machos = 0;
  let femeas = 0;
  let semLocalCount = 0;
  const ocupacaoPorLocal = new Map<string, number>();

  const faixasMap = new Map<
    string,
    { label: string; machos: number; femeas: number; total: number }
  >();
  GEDAVE_FAIXAS.forEach((f) =>
    faixasMap.set(f.key, { label: f.label, machos: 0, femeas: 0, total: 0 })
  );
  faixasMap.set("sem_data", {
    label: "Sem data nasc.",
    machos: 0,
    femeas: 0,
    total: 0,
  });

  for (const a of animaisAtivos) {
    const isM = a.sexo?.toUpperCase() === "M";
    if (isM) machos++;
    else femeas++;

    if (a.local_id) {
      ocupacaoPorLocal.set(
        a.local_id,
        (ocupacaoPorLocal.get(a.local_id) ?? 0) + 1
      );
    } else {
      semLocalCount++;
    }

    const { faixa } = classifyGedaveFaixa(
      a.data_nascimento ? a.data_nascimento.toISOString() : null,
      hoje
    );
    const bucket = faixasMap.get(faixa);
    if (bucket) {
      if (isM) bucket.machos++;
      else bucket.femeas++;
      bucket.total++;
    }
  }

  const pasturesOverview: PastureOverviewItem[] = locais.map((l) => ({
    id: l.id,
    nome: l.nome,
    tipo: l.tipo,
    area_hectares: l.area_hectares !== null ? Number(l.area_hectares) : null,
    capacidade_maxima: l.capacidade_maxima,
    ocupacao: ocupacaoPorLocal.get(l.id) ?? 0,
  }));

  const capacidadeTotal = pasturesOverview.reduce(
    (sum, p) => sum + (p.capacidade_maxima ?? 0),
    0
  );
  const ocupacaoAlocada = totalRebanho - semLocalCount;
  const taxaLotacaoGlobal =
    capacidadeTotal > 0
      ? Math.round((ocupacaoAlocada / capacidadeTotal) * 100)
      : 0;

  // 3) Financeiro (Receitas vs Despesas + Fluxo últimos 6 meses)
  let receitasAno = 0;
  let despesasAno = 0;

  const monthlyMap = new Map<string, MonthlyCashflowPoint>();
  for (let i = 5; i >= 0; i--) {
    const d = subMonths(hoje, i);
    const key = format(d, "yyyy-MM");
    const label = format(d, "MMM", { locale: ptBR });
    monthlyMap.set(key, {
      month: label.charAt(0).toUpperCase() + label.slice(1).replace(".", ""),
      receitas: 0,
      despesas: 0,
    });
  }

  for (const t of transacoesAno) {
    const val = Number(t.valor_total) || 0;
    if (t.tipo === "venda") receitasAno += val;
    if (t.tipo === "compra") despesasAno += val;

    if (t.data_negociacao >= sixMonthsAgo) {
      const key = format(t.data_negociacao, "yyyy-MM");
      const entry = monthlyMap.get(key);
      if (entry) {
        if (t.tipo === "venda") entry.receitas += val;
        if (t.tipo === "compra") entry.despesas += val;
      }
    }
  }

  for (const c of comprasInsumoAno) {
    const val = Number(c.valor_total) || 0;
    despesasAno += val;

    if (c.data_solicitacao >= sixMonthsAgo) {
      const key = format(c.data_solicitacao, "yyyy-MM");
      const entry = monthlyMap.get(key);
      if (entry) entry.despesas += val;
    }
  }

  const saldoAno = receitasAno - despesasAno;
  const cashflowData = Array.from(monthlyMap.values());

  // 4) Parcelas em aberto (Gado + Insumos)
  let totalAReceber = 0;
  let totalAPagar = 0;
  let parcelasVencidasCount = 0;

  const upcomingInstallments: DashboardInstallmentItem[] = [];

  for (const p of parcelasGadoPendentes) {
    const val = Number(p.valor) || 0;
    const isReceber = p.transacao?.tipo === "venda";
    const atrasada = new Date(p.data_vencimento) < inicioHoje;

    if (isReceber) totalAReceber += val;
    else totalAPagar += val;
    if (atrasada) parcelasVencidasCount++;

    upcomingInstallments.push({
      id: `g_${p.id}`,
      origem: "gado",
      tipo: isReceber ? "receber" : "pagar",
      parceiro: p.transacao?.parceiro?.nome || "Parceiro",
      valor: val,
      dataVencimento: p.data_vencimento,
      atrasada,
      href: "/parcelas",
    });
  }

  for (const p of parcelasInsumoPendentes) {
    const val = Number(p.valor) || 0;
    const atrasada = new Date(p.data_vencimento) < inicioHoje;

    totalAPagar += val;
    if (atrasada) parcelasVencidasCount++;

    upcomingInstallments.push({
      id: `i_${p.id}`,
      origem: "insumo",
      tipo: "pagar",
      parceiro: p.compra?.parceiro?.nome || "Fornecedor de Insumo",
      valor: val,
      dataVencimento: p.data_vencimento,
      atrasada,
      href: p.compra ? `/insumos/compras/${p.compra.id}` : "/insumos/compras",
    });
  }

  upcomingInstallments.sort(
    (a, b) => a.dataVencimento.getTime() - b.dataVencimento.getTime()
  );

  // 5) Vacinas
  const vacinasItems: DashboardVaccineItem[] = vacinasPendentesList
    .slice(0, 4)
    .map((v) => ({
      id: v.id,
      animalId: v.animal.id,
      animalLabel: v.animal.brinco || v.animal.nome || "Animal",
      vacinaNome: v.tipo_vacina.nome,
      dataPrevista: v.data_prevista,
      atrasada: new Date(v.data_prevista) < inicioHoje,
    }));

  const vacinasAtrasadasCount = vacinasPendentesList.filter(
    (v) => new Date(v.data_prevista) < inicioHoje
  ).length;

  // 6) Pills da Central de Atenção (apenas itens reais!)
  const monthNow = hoje.getMonth() + 1;
  const isCampanhaGedave = monthNow === 5 || monthNow === 11;

  const attentionItems: {
    label: string;
    href: string;
    tone: "danger" | "warning" | "info";
  }[] = [];

  if (vacinasAtrasadasCount > 0) {
    attentionItems.push({
      label: `${vacinasAtrasadasCount} vacina${vacinasAtrasadasCount > 1 ? "s" : ""} atrasada${vacinasAtrasadasCount > 1 ? "s" : ""}`,
      href: "/vacinas",
      tone: "danger",
    });
  }
  if (parcelasVencidasCount > 0) {
    attentionItems.push({
      label: `${parcelasVencidasCount} parcela${parcelasVencidasCount > 1 ? "s" : ""} vencida${parcelasVencidasCount > 1 ? "s" : ""}`,
      href: "/parcelas",
      tone: "danger",
    });
  }
  if (entregasAtrasadasCount > 0) {
    attentionItems.push({
      label: `${entregasAtrasadasCount} entrega${entregasAtrasadasCount > 1 ? "s" : ""} de insumo atrasada${entregasAtrasadasCount > 1 ? "s" : ""}`,
      href: "/insumos/recebimento",
      tone: "warning",
    });
  }
  if (semLocalCount > 0) {
    attentionItems.push({
      label: `${semLocalCount} ${semLocalCount > 1 ? "animais" : "animal"} sem pasto`,
      href: "/manejo",
      tone: "warning",
    });
  }
  if (partosProximosCount > 0) {
    attentionItems.push({
      label: `${partosProximosCount} parto${partosProximosCount > 1 ? "s" : ""} previsto${partosProximosCount > 1 ? "s" : ""} (30d)`,
      href: "/reproducao",
      tone: "info",
    });
  }
  if (isCampanhaGedave) {
    attentionItems.push({
      label: `Campanha GEDAVE aberta (${monthNow === 5 ? "Maio" : "Novembro"})`,
      href: "/relatorios/gedave",
      tone: "info",
    });
  }

  const dataHojeLabel = format(hoje, "EEEE, dd 'de' MMMM", { locale: ptBR });

  return (
    <AppShell title="Dashboard">
      <div className="space-y-6">
        {/* Faixa 1: Banner Executivo da Fazenda + Cotações de Mercado */}
        <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/8 via-card to-card">
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-medium capitalize text-muted-foreground">
                    {dataHojeLabel}
                  </p>
                  <h2 className="mt-0.5 flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
                    <Building2 className="h-5 w-5 text-primary" />
                    {fazenda?.nome || "Gestão Pecuária 360"}
                    {fazenda?.cidade && (
                      <span className="hidden text-sm font-normal text-muted-foreground sm:inline">
                        • {fazenda.cidade}/{fazenda.estado || "SP"}
                      </span>
                    )}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild size="sm">
                    <Link href="/animais/novo">
                      <Plus className="mr-1.5 h-4 w-4" />
                      Novo Animal
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/vendas/nova">
                      <TrendingUp className="mr-1.5 h-4 w-4" />
                      Nova Venda
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/manejo">
                      <ArrowLeftRight className="mr-1.5 h-4 w-4" />
                      Manejo
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/relatorios/gedave">
                      <ShieldCheck className="mr-1.5 h-4 w-4" />
                      Espelho GEDAVE
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Cotações do Mercado */}
              {latestQuotes.length > 0 && (
                <div className="flex flex-col gap-2 xl:items-end">
                  <div className="flex items-center justify-between gap-2 xl:justify-end">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Mercado Agro (SP)
                    </span>
                    <Link
                      href="/relatorios"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Ver evolução
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {latestQuotes.map((q) => (
                      <Link
                        key={q.produto}
                        href="/relatorios"
                        className="flex items-center gap-2.5 rounded-lg border bg-background/80 px-3 py-2 transition-colors hover:border-primary/40 hover:bg-background"
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: q.cor }}
                        />
                        <div className="leading-tight">
                          <p className="text-[11px] text-muted-foreground">
                            {q.label}
                          </p>
                          <p className="text-sm font-bold tabular-nums">
                            {formatCurrency(q.valor)}
                            {q.unidade && (
                              <span className="text-xs font-normal text-muted-foreground">
                                /{q.unidade}
                              </span>
                            )}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Faixa 2: Central de Atenção (Compacta e Acionável) */}
        {attentionItems.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card px-4 py-3">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              Atenção hoje:
            </span>
            {attentionItems.map((item) => (
              <Link key={item.label} href={item.href}>
                <Badge
                  variant="outline"
                  className={
                    item.tone === "danger"
                      ? "cursor-pointer border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300"
                      : item.tone === "warning"
                      ? "cursor-pointer border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
                      : "cursor-pointer border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300"
                  }
                >
                  {item.label}
                </Badge>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              <strong>Fazenda em dia:</strong> sem vacinas atrasadas, parcelas
              vencidas ou entregas pendentes hoje.
            </span>
          </div>
        )}

        {/* Faixa 3: 4 KPIs Essenciais (Patrimônio, Pastos, Resultado, Caixa) */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatsCard
            title="Rebanho Ativo"
            value={totalRebanho}
            description={`${machos} ${machos === 1 ? "macho" : "machos"} • ${femeas} ${femeas === 1 ? "fêmea" : "fêmeas"}`}
            icon={Beef}
            href="/animais"
            variant="success"
          />
          <StatsCard
            title="Lotação dos Pastos"
            value={capacidadeTotal > 0 ? `${taxaLotacaoGlobal}%` : `${locais.length}`}
            description={
              capacidadeTotal > 0
                ? `${ocupacaoAlocada} / ${capacidadeTotal} cab em ${locais.length} locais`
                : `${locais.length} locais cadastrados`
            }
            icon={MapPin}
            href="/manejo"
            variant={
              taxaLotacaoGlobal > 100
                ? "danger"
                : taxaLotacaoGlobal > 80
                ? "warning"
                : "info"
            }
          />
          <StatsCard
            title={`Resultado (${hoje.getFullYear()})`}
            value={formatCurrency(saldoAno)}
            description={`Rec: ${formatCurrency(receitasAno)}`}
            icon={Wallet}
            href="/relatorios"
            variant={saldoAno < 0 ? "danger" : "success"}
          />
          <StatsCard
            title="A Receber (Aberto)"
            value={formatCurrency(totalAReceber)}
            description={`A pagar: ${formatCurrency(totalAPagar)}`}
            icon={Receipt}
            href="/parcelas"
            variant={parcelasVencidasCount > 0 ? "warning" : "info"}
          />
        </div>

        {/* Faixa 4: Analítico Balanceado (Fluxo Financeiro 7 cols + Lotação dos Pastos 5 cols) */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <CashflowChart
              data={cashflowData}
              totais={{
                receitas: receitasAno,
                despesas: despesasAno,
                aReceber: totalAReceber,
                aPagar: totalAPagar,
              }}
            />
          </div>
          <div className="lg:col-span-5">
            <PastureOccupancyCard
              pastures={pasturesOverview}
              semLocalCount={semLocalCount}
            />
          </div>
        </div>

        {/* Faixa 5: Operacional em 3 Colunas Simétricas (Zero buracos!) */}
        <div className="grid gap-6 lg:grid-cols-3">
          <UpcomingInstallments items={upcomingInstallments.slice(0, 6)} />
          <SanitaryAndHerdCard
            vacinas={vacinasItems}
            faixas={Array.from(faixasMap.values())}
            totalAtivos={totalRebanho}
          />
          <RecentActivity />
        </div>
      </div>
    </AppShell>
  );
}
