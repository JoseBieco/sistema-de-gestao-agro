"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Info,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CommandMenu } from "./command-menu";
import type { ShellAlertsResult } from "@/app/shell-actions";

interface HeaderProps {
  title?: string;
  onOpenMobileMenu?: () => void;
  alerts?: ShellAlertsResult;
}

const SEGMENT_LABELS: Record<string, string> = {
  animais: "Animais",
  novo: "Novo",
  nova: "Nova",
  editar: "Editar",
  aplicar: "Aplicar",
  racas: "Raças",
  manejo: "Manejo",
  reproducao: "Reprodução",
  calendario: "Calendário",
  vacinas: "Vacinas",
  sanitario: "Sanitário",
  estoque: "Farmácia",
  doencas: "Livro de Doenças",
  insumos: "Insumos",
  catalogo: "Catálogo",
  compras: "Compras",
  recebimento: "Recebimentos",
  kardex: "Kardex",
  vendas: "Vendas",
  parcelas: "Parcelas",
  parceiros: "Parceiros",
  relatorios: "Relatórios",
  gedave: "GEDAVE",
  configuracoes: "Configurações",
};

// Segmentos intermediários que não possuem página própria (ex: "/sanitario")
const NON_LINKABLE_PREFIXES = new Set(["/sanitario"]);

function looksLikeId(segment: string) {
  return (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment) ||
    /^[0-9a-z]{16,}$/i.test(segment)
  );
}

interface Crumb {
  label: string;
  href: string;
  linkable: boolean;
}

function buildBreadcrumbs(pathname: string): Crumb[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length < 2) return [];

  const crumbs: Crumb[] = [];
  let acc = "";

  segments.forEach((seg, index) => {
    acc += `/${seg}`;
    const isLast = index === segments.length - 1;
    const label =
      SEGMENT_LABELS[seg] ??
      (looksLikeId(seg) ? "Detalhes" : seg.charAt(0).toUpperCase() + seg.slice(1));

    crumbs.push({
      label,
      href: acc,
      linkable: isLast || !NON_LINKABLE_PREFIXES.has(acc),
    });
  });

  return crumbs;
}

export function Header({ title = "Dashboard", onOpenMobileMenu, alerts }: HeaderProps) {
  const pathname = usePathname();
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  const [commandOpen, setCommandOpen] = useState(false);

  const breadcrumbs = useMemo(() => buildBreadcrumbs(pathname), [pathname]);

  const toggleTheme = () => {
    const target = resolvedTheme === "dark" ? "light" : "dark";
    if (systemTheme && target === systemTheme) {
      setTheme("system");
    } else {
      setTheme(target);
    }
  };

  const notifications = alerts?.notifications ?? [];
  const hasUrgent = (alerts?.vacinasAtrasadas ?? 0) + (alerts?.parcelasAtrasadas ?? 0) > 0;
  const totalCount = alerts?.totalBadge ?? 0;

  return (
    <>
      <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b bg-background/95 px-4 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:gap-4 md:px-6 print:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {onOpenMobileMenu && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onOpenMobileMenu}
              className="shrink-0 text-muted-foreground hover:text-foreground md:hidden"
              aria-label="Abrir menu de navegação"
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}
          <div className="min-w-0">
            {breadcrumbs.length > 0 && (
              <nav aria-label="Breadcrumbs" className="app-breadcrumb mb-0.5 hidden sm:block">
                <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  {breadcrumbs.map((crumb, idx) => {
                    const isCurrent = idx === breadcrumbs.length - 1;
                    return (
                      <li key={crumb.href} className="inline-flex items-center">
                        {crumb.linkable ? (
                          <Link
                            href={crumb.href}
                            aria-current={isCurrent ? "page" : undefined}
                            className={
                              isCurrent
                                ? "font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-xs"
                                : "transition-colors hover:text-foreground hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-xs"
                            }
                          >
                            {crumb.label}
                          </Link>
                        ) : (
                          <span>{crumb.label}</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </nav>
            )}
            <h1 className="truncate text-lg font-semibold leading-tight text-foreground md:text-xl">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Busca Rápida (Command Palette) */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCommandOpen(true)}
            className="hidden h-9 w-56 justify-between bg-muted/40 px-3 text-muted-foreground hover:text-foreground lg:flex"
          >
            <span className="flex items-center gap-2 text-sm font-normal">
              <Search className="h-4 w-4" />
              Buscar...
            </span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              Ctrl K
            </kbd>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCommandOpen(true)}
            className="text-muted-foreground hover:text-foreground lg:hidden"
            aria-label="Abrir busca rápida"
          >
            <Search className="h-5 w-5" />
          </Button>

          {/* Notificações Reais */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative text-muted-foreground hover:text-foreground"
                aria-label={
                  totalCount > 0
                    ? `Notificações (${totalCount} pendências)`
                    : "Notificações"
                }
              >
                <Bell className="h-5 w-5" />
                {totalCount > 0 && (
                  <span
                    className={`absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full ${
                      hasUrgent ? "bg-destructive" : "bg-amber-500"
                    }`}
                  />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Pendências e Alertas</span>
                {totalCount > 0 && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                    {totalCount}
                  </span>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {notifications.length > 0 ? (
                notifications.map((item) => {
                  const Icon =
                    item.severity === "danger"
                      ? AlertCircle
                      : item.severity === "warning"
                      ? Clock
                      : Info;
                  const iconColor =
                    item.severity === "danger"
                      ? "text-destructive"
                      : item.severity === "warning"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-blue-600 dark:text-blue-400";

                  return (
                    <DropdownMenuItem key={item.id} asChild>
                      <Link
                        href={item.href}
                        className="flex cursor-pointer items-start gap-3 py-2.5"
                      >
                        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-medium leading-tight">
                            {item.title}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {item.description}
                          </span>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center gap-1.5 py-6 text-center text-muted-foreground">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                  <p className="text-sm font-medium text-foreground">Tudo em dia!</p>
                  <p className="text-xs">Nenhum alerta sanitário ou financeiro no momento.</p>
                </div>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="text-muted-foreground hover:text-foreground"
          >
            <Moon className="h-5 w-5 dark:hidden" />
            <Sun className="hidden h-5 w-5 dark:block" />
            <span className="sr-only dark:hidden">Ativar tema escuro</span>
            <span className="hidden sr-only dark:inline">Ativar tema claro</span>
          </Button>

          {/* Configurações */}
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground"
          >
            <Link href="/configuracoes" aria-label="Configurações">
              <Settings className="h-5 w-5" />
            </Link>
          </Button>
        </div>
      </header>

      <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  );
}
