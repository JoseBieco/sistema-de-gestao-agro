import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, ChevronRight, MapPin } from "lucide-react";

export interface PastureOverviewItem {
  id: string;
  nome: string;
  tipo: string;
  area_hectares: number | null;
  capacidade_maxima: number | null;
  ocupacao: number;
}

interface PastureOccupancyCardProps {
  pastures: PastureOverviewItem[];
  semLocalCount: number;
}

export function PastureOccupancyCard({
  pastures,
  semLocalCount,
}: PastureOccupancyCardProps) {
  const sorted = [...pastures]
    .sort((a, b) => {
      const rateA = a.capacidade_maxima ? a.ocupacao / a.capacidade_maxima : 0;
      const rateB = b.capacidade_maxima ? b.ocupacao / b.capacidade_maxima : 0;
      return rateB - rateA;
    })
    .slice(0, 5);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-3">
        <div>
          <CardTitle className="text-base font-semibold">
            Lotação dos Pastos
          </CardTitle>
          <CardDescription>
            Ocupação atual vs. capacidade dos piquetes
          </CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="shrink-0 text-primary">
          <Link href="/manejo">
            Manejo
            <ChevronRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        {sorted.length > 0 ? (
          <div className="space-y-3.5">
            {sorted.map((p) => {
              const cap = p.capacidade_maxima ?? 0;
              const rate = cap > 0 ? (p.ocupacao / cap) * 100 : 0;
              const indicatorColor =
                rate > 100
                  ? "bg-red-600"
                  : rate > 80
                  ? "bg-amber-500"
                  : "bg-emerald-500";

              return (
                <Link
                  key={p.id}
                  href="/manejo"
                  className="block space-y-1.5 rounded-lg p-1.5 -mx-1.5 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate font-medium">{p.nome}</span>
                      <Badge
                        variant="outline"
                        className="hidden text-[10px] capitalize sm:inline-flex"
                      >
                        {p.tipo}
                      </Badge>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      <strong className="text-foreground">{p.ocupacao}</strong>
                      {cap > 0 ? ` / ${cap} cab` : " cab"}
                      {cap > 0 && (
                        <span
                          className={`ml-1.5 font-medium ${
                            rate > 100
                              ? "text-red-600 dark:text-red-400"
                              : rate > 80
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          ({Math.round(rate)}%)
                        </span>
                      )}
                    </span>
                  </div>
                  <Progress
                    value={Math.min(rate, 100)}
                    indicatorClassName={indicatorColor}
                  />
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed py-8 text-center text-muted-foreground">
            <MapPin className="mb-2 h-7 w-7 opacity-30" />
            <p className="text-sm font-medium text-foreground">
              Nenhum pasto cadastrado
            </p>
            <Button asChild size="sm" variant="outline" className="mt-3">
              <Link href="/manejo">Cadastrar Pastos</Link>
            </Button>
          </div>
        )}

        {semLocalCount > 0 && (
          <Link
            href="/manejo"
            className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 transition-colors hover:bg-amber-100/70 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
          >
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>{semLocalCount}</strong>{" "}
                {semLocalCount === 1 ? "animal sem pasto" : "animais sem pasto"}
              </span>
            </span>
            <span className="font-medium underline">Alocar</span>
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
