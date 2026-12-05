"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/data-table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatCurrency, formatDate, getStatusColor } from "@/lib/utils/format"
import { Plus, ShoppingCart, TrendingUp, Eye } from "lucide-react"
import { EmptyState } from "@/components/ui/empty-state"
import type { Transacao, TipoTransacao, Parceiro, Parcela } from "@/lib/types/database"

type TransacaoExtended = Transacao & {
  parceiro?: Parceiro | null
  parcelas?: Parcela[]
}

interface TransacoesPageClientProps {
  tipo: TipoTransacao
  initialTransacoes: TransacaoExtended[]
}

export function TransacoesPageClient({
  tipo,
  initialTransacoes,
}: TransacoesPageClientProps) {
  const router = useRouter()
  const [statusFilter, setStatusFilter] = useState("todos")

  const isCompra = tipo === "compra"
  const Icon = isCompra ? ShoppingCart : TrendingUp

  const stats = useMemo(
    () => ({
      total: initialTransacoes.length,
      valorTotal: initialTransacoes.reduce(
        (acc, t) => acc + (t.valor_total || 0),
        0
      ),
      pendentes: initialTransacoes.filter(
        (t) => t.status?.toLowerCase() === "pendente"
      ).length,
      finalizadas: initialTransacoes.filter(
        (t) => t.status?.toLowerCase() === "finalizada"
      ).length,
    }),
    [initialTransacoes]
  )

  const filteredTransacoes = useMemo(() => {
    if (statusFilter === "todos") return initialTransacoes
    return initialTransacoes.filter(
      (t) => t.status?.toLowerCase() === statusFilter
    )
  }, [initialTransacoes, statusFilter])

  const columns: ColumnDef<TransacaoExtended>[] = useMemo(
    () => [
      {
        accessorKey: "data_negociacao",
        header: "Data",
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatDate(row.original.data_negociacao)}
          </span>
        ),
      },
      {
        id: "parceiro",
        accessorFn: (row) => row.parceiro?.nome || "",
        header: isCompra ? "Vendedor" : "Comprador",
        cell: ({ row }) => (
          <Link
            href={`/${tipo}s/${row.original.id}`}
            className="font-medium text-primary hover:underline"
          >
            {row.original.parceiro?.nome || "Não informado"}
          </Link>
        ),
      },
      {
        accessorKey: "valor_total",
        header: "Valor Total",
        cell: ({ row }) => (
          <span
            className={`font-medium tabular-nums ${
              isCompra
                ? "text-red-600 dark:text-red-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {formatCurrency(row.original.valor_total || 0)}
          </span>
        ),
      },
      {
        id: "parcelas",
        accessorFn: (row) => {
          const pagas =
            row.parcelas?.filter((p) => p.status === "pago").length || 0
          const total = row.parcelas?.length || 0
          return `${pagas}/${total}`
        },
        header: "Parcelas",
        cell: ({ getValue }) => (
          <span className="tabular-nums">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: "forma_pagamento",
        header: "Forma Pgto",
        cell: ({ row }) => (
          <span className="capitalize">
            {row.original.forma_pagamento?.replace(/_/g, " ") || "-"}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge variant="outline" className={getStatusColor(row.original.status)}>
            {row.original.status.charAt(0).toUpperCase() +
              row.original.status.slice(1).toLowerCase()}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: "Ações",
        cell: ({ row }) => (
          <Button asChild variant="ghost" size="icon" aria-label="Ver detalhes">
            <Link href={`/${tipo}s/${row.original.id}`}>
              <Eye className="h-4 w-4" />
            </Link>
          </Button>
        ),
      },
    ],
    [isCompra, tipo]
  )

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-lg bg-primary/10 p-3">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-2xl font-bold tabular-nums">{stats.total}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div
              className={`rounded-lg p-3 ${
                isCompra ? "bg-red-500/10" : "bg-emerald-500/10"
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  isCompra
                    ? "text-red-600 dark:text-red-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Valor Total</p>
              <p
                className={`truncate text-xl font-bold tabular-nums ${
                  isCompra
                    ? "text-red-600 dark:text-red-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {formatCurrency(stats.valorTotal)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-lg bg-amber-500/10 p-3">
              <Icon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Pendentes</p>
              <p className="text-2xl font-bold tabular-nums">{stats.pendentes}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-lg bg-emerald-500/10 p-3">
              <Icon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Finalizadas</p>
              <p className="text-2xl font-bold tabular-nums">{stats.finalizadas}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5" />
            {isCompra ? "Compras de Gado" : "Vendas de Gado"}
          </CardTitle>
          <Button asChild>
            <Link href={isCompra ? "/compras/nova" : "/vendas/nova"}>
              <Plus className="mr-2 h-4 w-4" />
              Nova {isCompra ? "Compra" : "Venda"}
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {initialTransacoes.length > 0 ? (
            <DataTable
              columns={columns}
              data={filteredTransacoes}
              globalSearch
              searchPlaceholder={`Buscar por ${isCompra ? "vendedor" : "comprador"}, forma de pagamento...`}
              toolbarExtra={
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[155px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os status</SelectItem>
                    <SelectItem value="pendente">Pendentes</SelectItem>
                    <SelectItem value="finalizada">Finalizadas</SelectItem>
                    <SelectItem value="cancelada">Canceladas</SelectItem>
                  </SelectContent>
                </Select>
              }
            />
          ) : (
            <EmptyState
              icon={Icon}
              title={`Nenhuma ${isCompra ? "compra" : "venda"} registrada`}
              description={`Você ainda não registrou nenhuma transação de ${tipo}. Clique abaixo para começar.`}
              actionLabel={`Nova ${isCompra ? "Compra" : "Venda"}`}
              onAction={() =>
                router.push(isCompra ? "/compras/nova" : "/vendas/nova")
              }
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
