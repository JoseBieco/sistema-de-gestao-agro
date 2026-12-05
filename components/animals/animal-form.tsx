"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, ChevronsUpDown, Loader2, Save, X } from "lucide-react";
import type { Animal, Raca, Genero, OrigemAnimal, Local } from "@/lib/types/database";
import { differenceInMonths } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { getRacas } from "@/app/racas/actions";
import { getLocais } from "@/app/locais/actions";
import { getAnimais, createAnimal, updateAnimal } from "@/app/animais/actions";

interface AnimalFormProps {
  animal?: any;
  onSuccess?: () => void;
  onCancel?: () => void;
}

function AnimalCombobox({
  id,
  value,
  onChange,
  options,
  placeholder,
  emptyLabel,
  defaultValue,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: any[];
  placeholder: string;
  emptyLabel: string;
  defaultValue: string;
}) {
  const [open, setOpen] = useState(false);

  const selected = options.find((a) => a.id === value);
  const formatOption = (a: any) => {
    const label = [a.brinco, a.nome].filter(Boolean).join(" — ") || "Sem identificação";
    const year = a.data_nascimento
      ? ` (${new Date(a.data_nascimento).getFullYear()})`
      : "";
    return `${label}${year}`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          <span className={cn("truncate", !selected && "text-muted-foreground")}>
            {selected ? formatOption(selected) : placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command>
          <CommandInput placeholder="Digite o brinco ou nome..." />
          <CommandList>
            <CommandEmpty>{emptyLabel}</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="nao informado nenhum"
                onSelect={() => {
                  onChange(defaultValue);
                  setOpen(false);
                }}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    !selected ? "opacity-100" : "opacity-0"
                  )}
                />
                <span className="text-muted-foreground">Não informado</span>
              </CommandItem>
              {options.map((a) => {
                const text = formatOption(a);
                return (
                  <CommandItem
                    key={a.id}
                    value={`${a.brinco ?? ""} ${a.nome ?? ""}`}
                    onSelect={() => {
                      onChange(a.id);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === a.id ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="truncate">{text}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function AnimalForm({ animal, onSuccess, onCancel }: AnimalFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [racas, setRacas] = useState<Raca[]>([]);
  const [locais, setLocais] = useState<Local[]>([]);
  const [animais, setAnimais] = useState<any[]>([]);
  const [errors, setErrors] = useState<{ brinco?: string; raca_id?: string }>({});

  const initialBirthDate = animal?.data_nascimento
    ? new Date(animal.data_nascimento).toISOString().split("T")[0]
    : "";

  const [formData, setFormData] = useState({
    brinco: animal?.brinco || "",
    nome: animal?.nome || "",
    sexo: animal?.sexo || "M",
    data_nascimento: initialBirthDate,
    peso_nascimento: animal?.peso_nascimento?.toString() || "",
    origem: animal?.origem || "nascido",
    raca_id: animal?.raca_id || "default_raca_id",
    local_id: animal?.local_id || "default_local_id",
    mae_id: animal?.mae_id || "default_mae_id",
    pai_id: animal?.pai_id || "default_pai_id",
    observacoes: animal?.observacoes || "",
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [racasRes, locaisRes, animaisRes] = await Promise.all([
      getRacas(),
      getLocais(),
      getAnimais(),
    ]);

    if (racasRes) setRacas(racasRes);
    if (locaisRes) setLocais(locaisRes as Local[]);
    if (animaisRes) {
      setAnimais(
        animaisRes.filter(
          (a: any) =>
            a.status?.toUpperCase() !== "MORTO" &&
            a.status?.toUpperCase() !== "VENDIDO"
        )
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const nextErrors: { brinco?: string; raca_id?: string } = {};
    if (!formData.brinco.trim()) {
      nextErrors.brinco = "Informe o número do brinco.";
    }
    if (!formData.raca_id || formData.raca_id.startsWith("default_")) {
      nextErrors.raca_id = "Selecione uma raça.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.brinco) {
        document.getElementById("brinco")?.focus();
      }
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      const cleanId = (value: string) => {
        if (!value || value.startsWith("default_")) return null;
        return value;
      };

      const data = {
        brinco: formData.brinco.trim(),
        nome: formData.nome.trim() || null,
        sexo: formData.sexo,
        origem: formData.origem,
        observacoes: formData.observacoes.trim() || null,
        peso_nascimento: formData.peso_nascimento
          ? Number.parseFloat(formData.peso_nascimento)
          : null,
        raca_id: cleanId(formData.raca_id),
        local_id: cleanId(formData.local_id),
        mae_id: cleanId(formData.mae_id),
        pai_id: cleanId(formData.pai_id),
        data_nascimento: formData.data_nascimento
          ? new Date(formData.data_nascimento)
          : null,
      };

      if (animal?.id) {
        const res = await updateAnimal(animal.id, data);
        if (res?.error) {
          toast.error("Erro: " + res.error);
          return;
        }
      } else {
        const res = await createAnimal({ ...data, status: "ATIVO" });
        if (res?.error) {
          toast.error("Erro: " + res.error);
          return;
        }
      }

      onSuccess?.();
      toast.success("Animal salvo com sucesso!");
      router.push("/animais");
      router.refresh();
    } catch (error: any) {
      console.error("Erro interno:", error);
      toast.error("Erro ao salvar animal: " + (error.message || error));
    } finally {
      setLoading(false);
    }
  }

  // Função para verificar se um potencial pai/mãe tem idade compatível
  const isIdadeCompativel = (candidato: Animal) => {
    if (candidato.id === animal?.id) return false;

    if (formData.data_nascimento && candidato.data_nascimento) {
      return (
        new Date(candidato.data_nascimento) < new Date(formData.data_nascimento)
      );
    }

    if (candidato.data_nascimento) {
      const idadeMeses = differenceInMonths(
        new Date(),
        new Date(candidato.data_nascimento)
      );
      return idadeMeses >= 12;
    }

    return true;
  };

  const femeas = animais.filter(
    (a) => a.sexo === "F" && isIdadeCompativel(a)
  );
  const machos = animais.filter(
    (a) => a.sexo === "M" && isIdadeCompativel(a)
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Identificação */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Identificação</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="brinco">
                  Número do Brinco <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="brinco"
                  value={formData.brinco}
                  aria-invalid={Boolean(errors.brinco)}
                  onChange={(e) => {
                    setFormData({ ...formData, brinco: e.target.value });
                    if (errors.brinco) setErrors((prev) => ({ ...prev, brinco: undefined }));
                  }}
                  placeholder="Ex: B-2024-001"
                />
                {errors.brinco && (
                  <p className="text-xs text-destructive">{errors.brinco}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="nome">Nome (opcional)</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) =>
                    setFormData({ ...formData, nome: e.target.value })
                  }
                  placeholder="Ex: Mimosa"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sexo">Gênero</Label>
                <Select
                  value={formData.sexo}
                  onValueChange={(value: Genero) =>
                    setFormData({ ...formData, sexo: value })
                  }
                >
                  <SelectTrigger id="sexo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="M">Macho</SelectItem>
                    <SelectItem value="F">Fêmea</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="origem">Origem</Label>
                <Select
                  value={formData.origem}
                  onValueChange={(value: OrigemAnimal) =>
                    setFormData({ ...formData, origem: value })
                  }
                >
                  <SelectTrigger id="origem">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nascido">Nascido na Fazenda</SelectItem>
                    <SelectItem value="comprado">Comprado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="data_nascimento">Data de Nascimento</Label>
                <Input
                  id="data_nascimento"
                  type="date"
                  value={formData.data_nascimento}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      data_nascimento: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="peso_nascimento">Peso ao Nascer (kg)</Label>
                <Input
                  id="peso_nascimento"
                  type="number"
                  step="0.1"
                  value={formData.peso_nascimento}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      peso_nascimento: e.target.value,
                    })
                  }
                  placeholder="Ex: 35.5"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="raca_id">
                  Raça <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={formData.raca_id}
                  onValueChange={(value) => {
                    setFormData({ ...formData, raca_id: value });
                    if (errors.raca_id)
                      setErrors((prev) => ({ ...prev, raca_id: undefined }));
                  }}
                >
                  <SelectTrigger
                    id="raca_id"
                    aria-invalid={Boolean(errors.raca_id)}
                  >
                    <SelectValue placeholder="Selecione uma raça" />
                  </SelectTrigger>
                  <SelectContent>
                    {racas.map((raca) => (
                      <SelectItem key={raca.id} value={raca.id}>
                        {raca.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.raca_id && (
                  <p className="text-xs text-destructive">{errors.raca_id}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="local_id">Pasto / Local (opcional)</Label>
                <Select
                  value={formData.local_id}
                  onValueChange={(value) =>
                    setFormData({ ...formData, local_id: value })
                  }
                >
                  <SelectTrigger id="local_id">
                    <SelectValue placeholder="Selecione o pasto" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default_local_id">
                      Sem local definido
                    </SelectItem>
                    {locais.map((local) => (
                      <SelectItem key={local.id} value={local.id}>
                        {local.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Genealogia e Observações */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Genealogia e Observações</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="mae_id">Mãe</Label>
              <AnimalCombobox
                id="mae_id"
                value={formData.mae_id}
                onChange={(value) => setFormData({ ...formData, mae_id: value })}
                options={femeas}
                placeholder="Buscar mãe por brinco ou nome..."
                emptyLabel="Nenhuma fêmea compatível encontrada."
                defaultValue="default_mae_id"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pai_id">Pai</Label>
              <AnimalCombobox
                id="pai_id"
                value={formData.pai_id}
                onChange={(value) => setFormData({ ...formData, pai_id: value })}
                options={machos}
                placeholder="Buscar pai por brinco ou nome..."
                emptyLabel="Nenhum reprodutor compatível encontrado."
                defaultValue="default_pai_id"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="observacoes">Observações</Label>
              <Textarea
                id="observacoes"
                value={formData.observacoes}
                onChange={(e) =>
                  setFormData({ ...formData, observacoes: e.target.value })
                }
                placeholder="Informações adicionais sobre o animal..."
                rows={4}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel || (() => router.back())}
        >
          <X className="mr-2 h-4 w-4" />
          Cancelar
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          {animal ? "Atualizar" : "Cadastrar"}
        </Button>
      </div>
    </form>
  );
}
