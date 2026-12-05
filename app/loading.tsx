import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      {/* Banner Executivo */}
      <Skeleton className="h-[132px] w-full rounded-xl" />

      {/* Faixa de Atenção */}
      <Skeleton className="h-11 w-full rounded-xl" />

      {/* 4 KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border bg-card p-6 text-card-foreground shadow-xs"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-3.5 w-36" />
              </div>
              <Skeleton className="h-12 w-12 rounded-xl" />
            </div>
          </div>
        ))}
      </div>

      {/* Analítico 7 + 5 */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-[370px] w-full rounded-xl lg:col-span-7" />
        <Skeleton className="h-[370px] w-full rounded-xl lg:col-span-5" />
      </div>

      {/* Operacional 3 colunas */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-[340px] w-full rounded-xl" />
        <Skeleton className="h-[340px] w-full rounded-xl" />
        <Skeleton className="h-[340px] w-full rounded-xl" />
      </div>
    </div>
  );
}
