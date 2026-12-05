"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, ArrowLeftRight, Map } from "lucide-react";
import { PastureCard } from "./pasture-card";
import { MoveAnimalsDialog } from "./move-animals-dialog";
import { NewPastureDialog } from "./new-pasture-dialog";
import type { Local, Animal } from "@/lib/types/database";
import { deleteLocal } from "@/app/locais/actions";
import { toast } from "sonner";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface ManagementClientProps {
  locais: Local[];
  animais: Animal[];
}

export function ManagementClient({ locais, animais }: ManagementClientProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [newPastureOpen, setNewPastureOpen] = useState(false);
  const [localToDelete, setLocalToDelete] = useState<Local | null>(null);
  const [deletingLocal, setDeletingLocal] = useState(false);
  const [selectedOrigin, setSelectedOrigin] = useState<string | null>(null);
  const [localToEdit, setLocalToEdit] = useState<Local | null>(null);

  // Calcular ocupação
  const occupancyMap = animais.reduce((acc, animal) => {
    if (animal.local_id) {
      acc[animal.local_id] = (acc[animal.local_id] || 0) + 1;
    } else {
      acc["sem_local"] = (acc["sem_local"] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const filteredLocais = locais.filter((l) =>
    l.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleRefresh = () => {
    router.refresh();
  };

  const openMoveDialog = (originId?: string) => {
    setSelectedOrigin(originId || null);
    setMoveDialogOpen(true);
  };

  const handleEditLocal = (local: Local) => {
    setLocalToEdit(local);
    setNewPastureOpen(true);
  };

    const handleDeleteLocal = async (local: Local) => {
    const qty = occupancyMap[local.id] || 0;
    if (qty > 0) {
      toast.error(`Não é possível excluir o local "${local.nome}" pois ele possui ${qty} animais.`);
      return;
    }
    setLocalToDelete(local);
  };

  const confirmDeleteLocal = async () => {
    if (!localToDelete) return;
    setDeletingLocal(true);
    try {
      const res = await deleteLocal(localToDelete.id);
      if (res?.error) { toast.error("Erro: " + res.error); return; }
      toast.success("Local excluído com sucesso.");
      handleRefresh();
    } catch (e) {
      toast.error("Erro ao excluir local.");
    } finally {
      setDeletingLocal(false);
      setLocalToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Ações */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar pasto ou local..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" onClick={() => openMoveDialog()}>
            <ArrowLeftRight className="mr-2 h-4 w-4" />
            Movimentar
          </Button>
          <Button onClick={() => { setLocalToEdit(null); setNewPastureOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" />
            Novo Local
          </Button>
        </div>
      </div>

      {/* Alerta de animais sem local */}
      {occupancyMap["sem_local"] > 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="flex items-center gap-3">
            <div className="shrink-0 rounded-full bg-amber-100 p-2 dark:bg-amber-900/50">
              <Map className="h-5 w-5 text-amber-700 dark:text-amber-400" />
            </div>
            <div>
              <h3 className="font-medium text-amber-900 dark:text-amber-200">
                Animais sem localização definida
              </h3>
              <p className="text-sm text-amber-700 dark:text-amber-300/90">
                Existem {occupancyMap["sem_local"]} animais que não estão
                alocados em nenhum pasto.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="w-full shrink-0 border-amber-300 text-amber-800 hover:bg-amber-100 sm:w-auto dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-900/50"
            onClick={() => openMoveDialog("sem_local")}
          >
            Alocar Agora
          </Button>
        </div>
      )}

      {/* Grid de Pastos */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredLocais.map((local) => (
          <PastureCard
            key={local.id}
            local={local}
            currentOccupancy={occupancyMap[local.id] || 0}
            onClick={() => openMoveDialog(local.id)}
            onEdit={handleEditLocal}
            onDelete={handleDeleteLocal}
          />
        ))}
      </div>

      {filteredLocais.length === 0 && (
        <EmptyState
          icon={Map}
          title="Nenhum local cadastrado"
          description="Crie seu primeiro pasto ou curral para começar a alocar seus animais."
          actionLabel="Novo Local"
          onAction={() => { setLocalToEdit(null); setNewPastureOpen(true); }}
        />
      )}

      {/* Dialogs */}
      <MoveAnimalsDialog
        open={moveDialogOpen}
        onOpenChange={setMoveDialogOpen}
        onSuccess={handleRefresh}
        locais={locais}
        animais={animais}
        defaultOriginId={selectedOrigin}
      />

      <NewPastureDialog
        open={newPastureOpen}
        onOpenChange={setNewPastureOpen}
        onSuccess={handleRefresh}
        localToEdit={localToEdit}
      />

      <ConfirmDialog
        open={Boolean(localToDelete)}
        onOpenChange={(open) => {
          if (!open && !deletingLocal) setLocalToDelete(null);
        }}
        title="Excluir local"
        description={
          localToDelete
            ? `Tem certeza que deseja excluir o local "${localToDelete.nome}"? Esta ação não pode ser desfeita.`
            : ""
        }
        onConfirm={confirmDeleteLocal}
        loading={deletingLocal}
      />
    </div>
  );
}
