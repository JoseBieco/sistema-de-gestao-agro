"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { AnimalStatusDialog } from "./animal-status-dialog"
import { calcularIdade, getStatusColor } from "@/lib/utils/format"
import { MoreHorizontal, Eye, Edit, RefreshCw, Beef, MapPin } from "lucide-react"
import { EmptyState } from "@/components/ui/empty-state"
import type { Animal } from "@/lib/types/database"

interface AnimalsTableProps {
  animals: (Animal & { local?: { id: string; nome: string } | null })[]
  onRefresh: () => void
}

export function AnimalsTable({ animals, onRefresh }: AnimalsTableProps) {
  const router = useRouter()
  const [selectedAnimal, setSelectedAnimal] = useState<Animal | null>(null)
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)

  const columns: ColumnDef<Animal & { local?: { id: string; nome: string } | null }>[] = [
    {
      accessorKey: "brinco",
      header: "Brinco",
      cell: ({ row }) => (
        <Link
          href={`/animais/${row.original.id}`}
          className="font-semibold text-primary hover:underline focus-visible:underline"
        >
          {row.original.brinco || "Sem brinco"}
        </Link>
      ),
    },
    {
      accessorKey: "nome",
      header: "Nome",
      cell: ({ row }) =>
        row.original.nome ? (
          <Link
            href={`/animais/${row.original.id}`}
            className="hover:underline"
          >
            {row.original.nome}
          </Link>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      accessorKey: "sexo",
      header: "Gênero",
      cell: ({ row }) => (
        <Badge variant={row.original.sexo === "M" ? "default" : "secondary"}>
          {row.original.sexo === "M" ? "Macho" : "Fêmea"}
        </Badge>
      ),
    },
    {
      id: "raca",
      accessorFn: (row) => row.raca?.nome || "",
      header: "Raça",
      cell: ({ row }) => row.original.raca?.nome || "-",
    },
    {
      id: "local",
      accessorFn: (row) => row.local?.nome || "",
      header: "Local / Pasto",
      cell: ({ row }) =>
        row.original.local?.nome ? (
          <span className="inline-flex items-center gap-1 text-sm">
            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
            {row.original.local.nome}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">Sem local</span>
        ),
    },
    {
      accessorKey: "data_nascimento",
      header: "Idade",
      cell: ({ row }) =>
        row.original.data_nascimento
          ? calcularIdade(row.original.data_nascimento)
          : "-",
    },
    {
      accessorKey: "origem",
      header: "Origem",
      cell: ({ row }) => <span className="capitalize">{row.original.origem}</span>,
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
      cell: ({ row }) => {
        const animal = row.original

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Abrir menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Ações</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={`/animais/${animal.id}`}>
                  <Eye className="mr-2 h-4 w-4" />
                  Ver detalhes
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/animais/${animal.id}/editar`}>
                  <Edit className="mr-2 h-4 w-4" />
                  Editar
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSelectedAnimal(animal)
                  setStatusDialogOpen(true)
                }}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Alterar status
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]

  if (animals.length === 0) {
    return (
      <div className="py-12">
        <EmptyState
          icon={Beef}
          title="Nenhum animal cadastrado"
          description="Comece a gerenciar seu rebanho registrando os animais."
          actionLabel="Novo Animal"
          onAction={() => router.push("/animais/novo")}
        />
      </div>
    )
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={animals}
        globalSearch
        searchPlaceholder="Buscar por brinco, nome, raça ou pasto..."
      />
      <AnimalStatusDialog
        animal={selectedAnimal}
        open={statusDialogOpen}
        onOpenChange={setStatusDialogOpen}
        onSuccess={onRefresh}
      />
    </>
  )
}
