import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Receipt,
} from "lucide-react";

export interface DashboardInstallmentItem {
  id: string;
  origem: "gado" | "insumo";
  tipo: "receber" | "pagar";
  parceiro: string;
  valor: number;
  dataVencimento: Date;
  atrasada: boolean;
  href: string;
}

export function UpcomingInstallments({
  items,
}: {
  items: DashboardInstallmentItem[];
}) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Receipt className="h-4 w-4 text-primary" />
          Próximas Parcelas
        </CardTitle>
        <Button asChild variant="ghost" size="sm" className="text-primary">
          <Link href="/parcelas">
            Ver todas
            <ChevronRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="flex-1">
        {items.length > 0 ? (
          <div className="space-y-2">
            {items.map((item) => {
              const isReceber = item.tipo === "receber";
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex items-center gap-3 rounded-lg border p-2.5 transition-colors hover:border-primary/40 hover:bg-muted/50"
                >
                  <div
                    className={`rounded-lg p-2 ${
                      item.atrasada
                        ? "bg-red-500/10 text-red-600 dark:text-red-400"
                        : isReceber
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {isReceber ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {item.parceiro}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Vence {formatDate(item.dataVencimento)} •{" "}
                      {item.origem === "insumo" ? "Insumos" : "Gado"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={`text-sm font-semibold tabular-nums ${
                        isReceber
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-foreground"
                      }`}
                    >
                      {formatCurrency(item.valor)}
                    </p>
                    <Badge
                      variant={item.atrasada ? "destructive" : "outline"}
                      className="mt-0.5 text-[10px]"
                    >
                      {item.atrasada
                        ? "Vencida"
                        : isReceber
                        ? "Receber"
                        : "Pagar"}
                    </Badge>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center text-muted-foreground">
            <CheckCircle2 className="mb-2 h-7 w-7 text-emerald-600 opacity-70 dark:text-emerald-400" />
            <p className="text-sm font-medium text-foreground">
              Sem parcelas pendentes
            </p>
            <p className="mt-0.5 text-xs">
              Todas as contas a pagar e receber estão quitadas.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
