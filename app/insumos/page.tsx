import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Package, ShoppingCart, Truck, History, AlertTriangle, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/utils/format";

export default async function InsumosDashboardPage() {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const em30Dias = new Date(hoje);
  em30Dias.setDate(em30Dias.getDate() + 30);

  const [
    totalCatalogo,
    pedidosPendentes,
    totalMovimentacoes,
    entregasAtrasadas,
    lotesVencendo,
  ] = await Promise.all([
    prisma.itemEstoque.count({ where: { categoria: "INSUMO" } }),
    prisma.insumoCompra.count({
      where: {
        status_entrega: { in: ["PENDENTE", "PARCIALMENTE_ENTREGUE"] },
      },
    }),
    prisma.movimentacaoEstoque.count({
      where: { item: { categoria: "INSUMO" } },
    }),
    prisma.insumoCompra.findMany({
      where: {
        status_entrega: { in: ["PENDENTE", "PARCIALMENTE_ENTREGUE"] },
        data_prevista_entrega: { lt: hoje },
      },
      include: { parceiro: true },
      orderBy: { data_prevista_entrega: "asc" },
      take: 8,
    }),
    prisma.movimentacaoEstoque.findMany({
      where: {
        item: { categoria: "INSUMO" },
        tipo_transacao: "ENTRADA_COMPRA",
        data_validade: { gte: hoje, lte: em30Dias },
      },
      include: { item: true },
      orderBy: { data_validade: "asc" },
      take: 8,
    }),
  ]);

  return (
    <AppShell title="Nutrição e Insumos">
      <div className="mb-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Catálogo</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">{totalCatalogo}</p>
            <p className="mb-4 text-xs text-muted-foreground">
              Insumos cadastrados no estoque.
            </p>
            <Button asChild className="w-full" variant="outline" size="sm">
              <Link href="/insumos/catalogo">Acessar Catálogo</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Compras</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">{pedidosPendentes}</p>
            <p className="mb-4 text-xs text-muted-foreground">
              Pedidos aguardando entrega.
            </p>
            <Button asChild className="w-full" variant="outline" size="sm">
              <Link href="/insumos/compras">Acessar Compras</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recebimentos</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">{entregasAtrasadas.length}</p>
            <p className="mb-4 text-xs text-muted-foreground">
              Entregas com data vencida.
            </p>
            <Button asChild className="w-full" variant="outline" size="sm">
              <Link href="/insumos/recebimento">Acessar Romaneios</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kardex</CardTitle>
            <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">{totalMovimentacoes}</p>
            <p className="mb-4 text-xs text-muted-foreground">
              Movimentações auditadas.
            </p>
            <Button asChild className="w-full" variant="outline" size="sm">
              <Link href="/insumos/kardex">Acessar Kardex</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-red-200 dark:border-red-900/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
              Entregas Atrasadas ({entregasAtrasadas.length})
            </CardTitle>
            <CardDescription>
              Pedidos que já passaram da data prevista de entrega.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {entregasAtrasadas.length > 0 ? (
              <div className="space-y-2">
                {entregasAtrasadas.map((pedido) => (
                  <Link
                    key={pedido.id}
                    href={`/insumos/compras/${pedido.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors hover:border-red-300 hover:bg-muted/50 dark:hover:border-red-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {pedido.parceiro?.nome || "Fornecedor"}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        Prevista:{" "}
                        {pedido.data_prevista_entrega
                          ? formatDate(pedido.data_prevista_entrega)
                          : "-"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold tabular-nums">
                        {formatCurrency(Number(pedido.valor_total))}
                      </p>
                      <Badge variant="destructive" className="text-[10px]">
                        {pedido.status_entrega === "PARCIALMENTE_ENTREGUE"
                          ? "Parcial"
                          : "Pendente"}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
                <Truck className="mb-2 h-8 w-8 opacity-20" />
                <p className="text-sm">Nenhuma entrega atrasada no momento.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-amber-200 dark:border-amber-900/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <Clock className="h-5 w-5" />
              Lotes Próximos ao Vencimento ({lotesVencendo.length})
            </CardTitle>
            <CardDescription>
              Insumos que vencem nos próximos 30 dias.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {lotesVencendo.length > 0 ? (
              <div className="space-y-2">
                {lotesVencendo.map((mov) => (
                  <Link
                    key={mov.id}
                    href={`/insumos/catalogo/${mov.item_id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors hover:border-amber-300 hover:bg-muted/50 dark:hover:border-amber-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{mov.item.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {mov.numero_lote ? `Lote ${mov.numero_lote}` : "Sem lote"} •{" "}
                        {Number(mov.quantidade)} {mov.item.unidade_medida}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="shrink-0 border-amber-300 bg-amber-50 text-amber-800 tabular-nums dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    >
                      {mov.data_validade ? formatDate(mov.data_validade) : "-"}
                    </Badge>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
                <Package className="mb-2 h-8 w-8 opacity-20" />
                <p className="text-sm">Nenhum lote vencendo em breve.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
