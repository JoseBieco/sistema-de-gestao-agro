import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils/format";
import { Beef, Syringe, DollarSign, ShoppingCart, Activity as ActivityIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";

interface Activity {
  id: string;
  type: "animal" | "vacina" | "compra" | "venda";
  title: string;
  description: string;
  href: string;
  date: Date;
}

const iconMap = {
  animal: Beef,
  vacina: Syringe,
  compra: ShoppingCart,
  venda: DollarSign,
};

const colorMap = {
  animal: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  vacina: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  compra: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  venda: "bg-primary/10 text-primary",
};

export async function RecentActivity() {
  const [animais, transacoes, vacinas] = await Promise.all([
    prisma.animal.findMany({ orderBy: { created_at: "desc" }, take: 4 }),
    prisma.transacao.findMany({ orderBy: { data_negociacao: "desc" }, take: 4 }),
    prisma.agendaVacina.findMany({
      where: { status: "aplicada" },
      orderBy: { data_aplicacao: "desc" },
      take: 4,
      include: { animal: true, tipo_vacina: true },
    }),
  ]);

  const activities: Activity[] = [];

  animais.forEach((a) => {
    activities.push({
      id: `an_${a.id}`,
      type: "animal",
      title: "Animal cadastrado",
      description: `Brinco ${a.brinco || a.nome}`,
      href: `/animais/${a.id}`,
      date: a.created_at,
    });
  });

  transacoes.forEach((t) => {
    activities.push({
      id: `tr_${t.id}`,
      type: t.tipo as "compra" | "venda",
      title: t.tipo === "compra" ? "Compra de gado" : "Venda de gado",
      description: `R$ ${Number(t.valor_total).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
      })}`,
      href: t.tipo === "compra" ? `/compras/${t.id}` : `/vendas/${t.id}`,
      date: t.data_negociacao,
    });
  });

  vacinas.forEach((v) => {
    if (v.data_aplicacao) {
      activities.push({
        id: `vc_${v.id}`,
        type: "vacina",
        title: "Vacina aplicada",
        description: `${v.tipo_vacina.nome} • ${v.animal.brinco || v.animal.nome}`,
        href: `/animais/${v.animal_id}`,
        date: v.data_aplicacao,
      });
    }
  });

  activities.sort((a, b) => b.date.getTime() - a.date.getTime());
  const recentActivities = activities.slice(0, 6);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <ActivityIcon className="h-4 w-4 text-primary" />
          Atividade Recente
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        {recentActivities.length > 0 ? (
          <div className="space-y-2">
            {recentActivities.map((activity) => {
              const Icon = iconMap[activity.type];
              return (
                <Link
                  key={activity.id}
                  href={activity.href}
                  className="flex items-center gap-3 rounded-lg border p-2.5 transition-colors hover:border-primary/40 hover:bg-muted/50"
                >
                  <div className={`shrink-0 rounded-lg p-2 ${colorMap[activity.type]}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium leading-tight">
                      {activity.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {activity.description}
                    </p>
                  </div>
                  <time className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                    {formatDate(activity.date.toISOString())}
                  </time>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex h-full min-h-[200px] items-center justify-center text-center text-sm text-muted-foreground">
            Nenhuma atividade recente registrada.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
