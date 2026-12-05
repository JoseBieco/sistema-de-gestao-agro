import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils/format";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Syringe,
} from "lucide-react";

export interface DashboardVaccineItem {
  id: string;
  animalId: string;
  animalLabel: string;
  vacinaNome: string;
  dataPrevista: Date;
  atrasada: boolean;
}

export interface HerdBracketSummary {
  label: string;
  machos: number;
  femeas: number;
  total: number;
}

interface SanitaryAndHerdCardProps {
  vacinas: DashboardVaccineItem[];
  faixas: HerdBracketSummary[];
  totalAtivos: number;
}

export function SanitaryAndHerdCard({
  vacinas,
  faixas,
  totalAtivos,
}: SanitaryAndHerdCardProps) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Syringe className="h-4 w-4 text-primary" />
          Sanitário & Rebanho
        </CardTitle>
        <Button asChild variant="ghost" size="sm" className="text-primary">
          <Link href="/vacinas">
            Vacinas
            <ChevronRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-5">
        {/* Próximas Vacinas */}
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Agenda de Vacinas
          </p>
          {vacinas.length > 0 ? (
            <div className="space-y-2">
              {vacinas.map((v) => (
                <Link
                  key={v.id}
                  href={`/animais/${v.animalId}`}
                  className="flex items-center gap-3 rounded-lg border p-2.5 transition-colors hover:border-primary/40 hover:bg-muted/50"
                >
                  <div
                    className={`rounded-lg p-1.5 ${
                      v.atrasada
                        ? "bg-red-500/10 text-red-600 dark:text-red-400"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {v.atrasada ? (
                      <AlertCircle className="h-4 w-4" />
                    ) : (
                      <Syringe className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {v.animalLabel}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {v.vacinaNome}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge
                      variant={v.atrasada ? "destructive" : "secondary"}
                      className="text-[10px]"
                    >
                      {v.atrasada ? "Atrasada" : "Pendente"}
                    </Badge>
                    <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                      {formatDate(v.dataPrevista)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Nenhuma vacina pendente no momento.</span>
            </div>
          )}
        </div>

        {/* Resumo por Faixa Etária (GEDAVE) */}
        <div className="space-y-2 border-t pt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Rebanho por Era (GEDAVE)
            </p>
            <Link
              href="/relatorios/gedave"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Espelho GEDAVE
            </Link>
          </div>

          {totalAtivos > 0 ? (
            <div className="space-y-2">
              {faixas
                .filter((f) => f.total > 0)
                .map((f) => {
                  const pct = Math.round((f.total / totalAtivos) * 100);
                  return (
                    <div key={f.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-foreground">
                          {f.label}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {f.machos}M • {f.femeas}F{" "}
                          <strong className="text-foreground">
                            ({f.total})
                          </strong>
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${Math.max(pct, 6)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Cadastre animais ativos para visualizar as faixas etárias.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
