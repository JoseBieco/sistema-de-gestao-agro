"use client";

import type React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { MobileSidebar, Sidebar } from "./sidebar";
import { Header } from "./header";
import { cn } from "@/lib/utils";
import { getShellAlerts, type ShellAlertsResult } from "@/app/shell-actions";

const COLLAPSED_STORAGE_KEY = "sidebar:collapsed";

const ROUTE_DEFAULT_TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/animais": "Animais",
  "/animais/novo": "Novo Animal",
  "/racas": "Raças",
  "/manejo": "Manejo e Pastos",
  "/reproducao": "Reprodução",
  "/calendario": "Calendário Sanitário",
  "/vacinas": "Vacinas",
  "/sanitario/estoque": "Farmácia / Estoque Sanitário",
  "/sanitario/estoque/novo": "Novo Produto Sanitário",
  "/sanitario/doencas": "Livro de Doenças",
  "/sanitario/doencas/novo": "Nova Ocorrência",
  "/sanitario/doencas/aplicar": "Aplicar Tratamento",
  "/insumos": "Nutrição e Insumos",
  "/insumos/catalogo": "Catálogo de Insumos",
  "/insumos/compras": "Compras de Insumos",
  "/insumos/compras/novo": "Novo Pedido de Compra",
  "/insumos/recebimento": "Recebimentos",
  "/insumos/kardex": "Kardex",
  "/compras": "Compras de Gado",
  "/compras/nova": "Nova Compra",
  "/vendas": "Vendas de Gado",
  "/vendas/nova": "Nova Venda",
  "/parcelas": "Parcelas",
  "/parceiros": "Parceiros",
  "/relatorios": "Relatórios",
  "/relatorios/gedave": "Declaração de Rebanho (GEDAVE)",
  "/configuracoes": "Configurações",
};

function getDefaultTitleForPath(pathname: string): string {
  if (ROUTE_DEFAULT_TITLES[pathname]) return ROUTE_DEFAULT_TITLES[pathname];
  if (pathname.startsWith("/animais/") && pathname.endsWith("/editar")) {
    return "Editar Animal";
  }
  if (pathname.startsWith("/animais/")) return "Detalhes do Animal";
  if (pathname.startsWith("/compras/")) return "Detalhes da Compra";
  if (pathname.startsWith("/vendas/")) return "Detalhes da Venda";
  if (pathname.startsWith("/insumos/compras/") && pathname.endsWith("/editar")) {
    return "Editar Pedido";
  }
  if (pathname.startsWith("/insumos/compras/")) return "Detalhes do Pedido";
  if (pathname.startsWith("/insumos/catalogo/")) return "Extrato do Insumo";
  if (pathname.startsWith("/insumos/recebimento/")) return "Romaneio de Entrega";
  if (pathname.startsWith("/sanitario/doencas/") && pathname.endsWith("/editar")) {
    return "Editar Ocorrência";
  }
  if (pathname.startsWith("/sanitario/estoque/") && pathname.endsWith("/editar")) {
    return "Editar Produto";
  }
  return "Gestão Pecuária 360";
}

interface ShellContextValue {
  setCustomTitle: (title: string | undefined) => void;
}

const ShellContext = createContext<ShellContextValue | null>(null);

export function PersistentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState<string | undefined>(undefined);
  const [alerts, setAlerts] = useState<ShellAlertsResult | undefined>(undefined);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(COLLAPSED_STORAGE_KEY);
      if (stored !== null) setCollapsed(stored === "true");
    } catch {
      // localStorage indisponível — segue com o padrão (expandida).
    }
  }, []);

  // Reseta título customizado ao mudar de rota para que skeletons (loading.tsx)
  // já mostrem o título da rota de destino imediatamente.
  useEffect(() => {
    setCustomTitle(undefined);
  }, [pathname]);

  // Busca alertas reais do banco para o Header e badges da Sidebar
  useEffect(() => {
    let cancelled = false;
    getShellAlerts().then((data) => {
      if (!cancelled) setAlerts(data);
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const handleCollapsedChange = useCallback((value: boolean) => {
    setCollapsed(value);
    try {
      window.localStorage.setItem(COLLAPSED_STORAGE_KEY, String(value));
    } catch {
      // ok seguir sem persistir
    }
  }, []);

  const handleOpenMobileMenu = useCallback(() => {
    setMobileMenuOpen(true);
  }, []);

  const sidebarBadges = useMemo(() => {
    const map: Record<string, number> = {};
    if (alerts?.vacinasAtrasadas) map["/vacinas"] = alerts.vacinasAtrasadas;
    if (alerts?.parcelasAtrasadas) map["/parcelas"] = alerts.parcelasAtrasadas;
    return map;
  }, [alerts]);

  const contextValue = useMemo(
    () => ({ setCustomTitle }),
    []
  );

  const resolvedTitle = customTitle ?? getDefaultTitleForPath(pathname);

  return (
    <ShellContext.Provider value={contextValue}>
      <div className="min-h-screen bg-background">
        <Sidebar
          collapsed={collapsed}
          onCollapsedChange={handleCollapsedChange}
          badges={sidebarBadges}
        />
        <MobileSidebar
          open={mobileMenuOpen}
          onOpenChange={setMobileMenuOpen}
          badges={sidebarBadges}
        />
        <div
          className={cn(
            "transition-all duration-300 print:pl-0",
            collapsed ? "md:pl-[70px]" : "md:pl-[260px]"
          )}
        >
          <Header
            title={resolvedTitle}
            onOpenMobileMenu={handleOpenMobileMenu}
            alerts={alerts}
          />
          <main className="p-4 md:p-6 print:p-0">{children}</main>
        </div>
      </div>
    </ShellContext.Provider>
  );
}

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
}

/**
 * Mantido para compatibilidade com todas as páginas existentes:
 * quando envolvido por PersistentShell no layout raiz, apenas registra o título
 * da página sem remontar Sidebar/Header entre navegações.
 */
export function AppShell({ children, title }: AppShellProps) {
  const shell = useContext(ShellContext);

  useEffect(() => {
    if (!shell || !title) return;
    shell.setCustomTitle(title);
  }, [shell, title]);

  if (shell) {
    return <>{children}</>;
  }

  // Fallback seguro caso AppShell seja renderizado isoladamente fora do RootLayout
  return <PersistentShell>{children}</PersistentShell>;
}
