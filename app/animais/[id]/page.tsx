import { notFound } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, calcularIdade, getStatusColor } from "@/lib/utils/format";
import { Edit, ArrowLeft, Beef, Syringe, Dna, MapPin, ArrowLeftRight } from "lucide-react";
import { WeightHistory } from "@/components/animals/weight-history";
import { FamilyMember, GenealogyTree } from "@/components/animals/genealogy-tree";
import { getAnimalDetailed } from "../actions";

interface AnimalPageProps {
  params: Promise<{ id: string }>;
}

export default async function AnimalPage({ params }: AnimalPageProps) {
  const { id } = await params;
  
  // Busca os detalhes do animal
  const animalData = await getAnimalDetailed(id);

  if (!animalData) {
    console.error("Erro ao buscar animal:", id);
    notFound();
  }

  const historicoPesagem = animalData.historico_pesagem;

  const rawFilhos = [
    ...(animalData.filhos_mae || []),
    ...(animalData.filhos_pai || []),
  ];

  const filhos: FamilyMember[] = rawFilhos
    .map((f: any) => ({
      id: f.id,
      brinco: f.brinco || f.brinco,
      nome: f.nome,
    }))
    .sort((a, b) => (a.brinco || "").localeCompare(b.brinco || ""));

  const animalPrincipal: FamilyMember = {
    id: animalData.id,
    brinco: animalData.brinco || animalData.brinco,
    nome: animalData.nome,
    sexo: animalData.sexo || animalData.sexo,
  };

  const pai: FamilyMember | null = animalData.pai
    ? {
        id: animalData.pai.id,
        brinco: animalData.pai.brinco || animalData.pai.brinco,
        nome: animalData.pai.nome,
      }
    : null;

  const mae: FamilyMember | null = animalData.mae
    ? {
        id: animalData.mae.id,
        brinco: animalData.mae.brinco || animalData.mae.brinco,
        nome: animalData.mae.nome,
      }
    : null;

  const vacinas = animalData.agenda_vacinas;

  return (
    <AppShell title="Detalhes do Animal">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Link href="/animais">
              <Button variant="ghost" size="icon" aria-label="Voltar para lista de animais">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h2 className="text-2xl font-bold">
                {[animalData.brinco, animalData.nome].filter(Boolean).join(" — ") || "Animal"}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={getStatusColor(animalData.status)}>
                  {animalData.status.charAt(0).toUpperCase() +
                    animalData.status.slice(1).toLowerCase()}
                </Badge>
                <Badge
                  variant={animalData.sexo === "M" ? "default" : "secondary"}
                >
                  {animalData.sexo === "M" ? "Macho" : "Fêmea"}
                </Badge>
                {animalData.local?.nome && (
                  <Link href="/manejo">
                    <Badge variant="outline" className="gap-1 hover:bg-muted">
                      <MapPin className="h-3 w-3" />
                      {animalData.local.nome}
                    </Badge>
                  </Link>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/manejo">
                <ArrowLeftRight className="mr-2 h-4 w-4" />
                Manejo
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/animais/${id}/editar`}>
                <Edit className="mr-2 h-4 w-4" />
                Editar
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Info */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Beef className="h-5 w-5" />
                Informações Gerais
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm text-muted-foreground">Brinco</dt>
                  <dd className="text-sm font-medium">
                    {animalData.brinco || "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Nome</dt>
                  <dd className="text-sm font-medium">
                    {animalData.nome || "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Raça</dt>
                  <dd className="text-sm font-medium">
                    {animalData.raca?.nome || "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Origem</dt>
                  <dd className="text-sm font-medium capitalize">
                    {animalData.origem}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">
                    Data de Nascimento
                  </dt>
                  <dd className="text-sm font-medium">
                    {animalData.data_nascimento
                      ? formatDate(animalData.data_nascimento)
                      : "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Idade</dt>
                  <dd className="text-sm font-medium">
                    {animalData.data_nascimento
                      ? calcularIdade(animalData.data_nascimento)
                      : "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">
                    Peso ao Nascer
                  </dt>
                  <dd className="text-sm font-medium">
                    {animalData.peso_nascimento
                      ? `${animalData.peso_nascimento} kg`
                      : "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Peso Atual</dt>
                  <dd className="text-sm font-medium">
                    {animalData.peso_atual
                      ? `${animalData.peso_atual} kg`
                      : "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Pasto / Local Atual</dt>
                  <dd className="text-sm font-medium">
                    {animalData.local?.nome ? (
                      <Link
                        href="/manejo"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        {animalData.local.nome}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">Sem local definido</span>
                    )}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Dna className="h-5 w-5" />
                Genealogia
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* MÃE */}
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Mãe</p>
                  {animalData.mae_id ? (
                    <span className="text-sm font-medium">
                      {animalData.mae?.brinco ||
                        animalData.mae?.brinco ||
                        animalData.mae?.nome ||
                        "Sem identificação"}
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Não informada
                    </span>
                  )}
                </div>

                {animalData.mae_id && (
                  <Link href={`/animais/${animalData.mae_id}`}>
                    <Button variant="outline" size="sm" className="h-7 text-xs">
                      Acessar detalhes
                    </Button>
                  </Link>
                )}
              </div>

              {/* PAI */}
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Pai</p>
                  {animalData.pai_id ? (
                    <span className="text-sm font-medium">
                      {animalData.pai?.brinco ||
                        animalData.pai?.brinco ||
                        animalData.pai?.nome ||
                        "Sem identificação"}
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Não informado
                    </span>
                  )}
                </div>

                {animalData.pai_id && (
                  <Link href={`/animais/${animalData.pai_id}`}>
                    <Button variant="outline" size="sm" className="h-7 text-xs">
                      Acessar detalhes
                    </Button>
                  </Link>
                )}
              </div>

            </CardContent>
          </Card>

          {animalData.observacoes && (
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-base">Observações</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-line">
                  {animalData.observacoes}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Genealogia Visual */}
          <div className="lg:col-span-3">
            {/* // @ts-expect-error Ajustar as tipagens depois */}
            <GenealogyTree
              animal={animalPrincipal}
              pai={pai}
              mae={mae}
              filhos={filhos}
            />
          </div>

          {/* Histórico de Peso */}
          <div className="lg:col-span-3">
            <WeightHistory
              animalId={animalData.id}
              history={historicoPesagem || []}
              currentWeight={animalData.peso_atual}
            />
          </div>

          {/* Vaccine History */}
          <Card className="lg:col-span-3">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Syringe className="h-5 w-5" />
                Histórico de Vacinas
              </CardTitle>
              <Link href={`/vacinas?animal=${id}`}>
                <Button variant="outline" size="sm">
                  Ver todas
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {vacinas && vacinas.length > 0 ? (
                <div className="space-y-2">
                  {vacinas.map((v: any) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {v.tipo_vacina?.nome}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Prevista: {formatDate(v.data_prevista)}
                          {v.data_aplicacao &&
                            ` | Aplicada: ${formatDate(v.data_aplicacao)}`}
                        </p>
                      </div>
                      <Badge className={getStatusColor(v.status)}>
                        {v.status.charAt(0).toUpperCase() + v.status.slice(1)}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Nenhuma vacina registrada
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
