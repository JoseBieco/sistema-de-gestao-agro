"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Baby,
  Beef,
  Calendar,
  ClipboardList,
  FileText,
  LayoutDashboard,
  List,
  Loader2,
  Package,
  Pill,
  Plus,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Stethoscope,
  Syringe,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { searchGlobal, type GlobalSearchResult } from "@/app/shell-actions";

const QUICK_ACTIONS = [
  { label: "Cadastrar Novo Animal", href: "/animais/novo", icon: Plus, keywords: "animal boi vaca bezerro novo" },
  { label: "Registrar Nova Venda de Gado", href: "/vendas/nova", icon: TrendingUp, keywords: "venda gado receita faturamento" },
  { label: "Registrar Nova Compra de Gado", href: "/compras/nova", icon: ShoppingCart, keywords: "compra gado despesa" },
  { label: "Novo Pedido de Insumos", href: "/insumos/compras/novo", icon: Package, keywords: "compra insumo racao sal nutricao" },
  { label: "Aplicar Tratamento Sanitário", href: "/sanitario/doencas/aplicar", icon: Stethoscope, keywords: "doenca remedio tratamento aplicar" },
];

const PAGES = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard, keywords: "inicio home resumo" },
  { label: "Animais (Rebanho)", href: "/animais", icon: Beef, keywords: "gado rebanho brinco" },
  { label: "Raças", href: "/racas", icon: ClipboardList, keywords: "nelore angus racas" },
  { label: "Manejo e Pastos", href: "/manejo", icon: ArrowLeftRight, keywords: "pasto piquete curral movimentar lotacao" },
  { label: "Reprodução", href: "/reproducao", icon: Baby, keywords: "prenha parto cio cobertura inseminacao" },
  { label: "Calendário Sanitário", href: "/calendario", icon: Calendar, keywords: "calendario meses vacinacao" },
  { label: "Vacinas", href: "/vacinas", icon: Syringe, keywords: "agenda vacina atrasada pendente" },
  { label: "Farmácia / Estoque Sanitário", href: "/sanitario/estoque", icon: Pill, keywords: "remedio medicamento farmacia" },
  { label: "Livro de Doenças", href: "/sanitario/doencas", icon: Stethoscope, keywords: "protocolo ocorrencia doenca" },
  { label: "Insumos — Visão Geral", href: "/insumos", icon: Package, keywords: "nutricao estoque insumos" },
  { label: "Catálogo de Insumos", href: "/insumos/catalogo", icon: ClipboardList, keywords: "catalogo insumo racao" },
  { label: "Compras de Insumos", href: "/insumos/compras", icon: ShoppingCart, keywords: "pedidos compras insumos" },
  { label: "Recebimentos (Romaneios)", href: "/insumos/recebimento", icon: Truck, keywords: "romaneio entrega recebimento" },
  { label: "Kardex de Estoque", href: "/insumos/kardex", icon: List, keywords: "kardex movimentacao extrato" },
  { label: "Compras de Gado", href: "/compras", icon: ShoppingCart, keywords: "financeiro compras gado" },
  { label: "Vendas de Gado", href: "/vendas", icon: TrendingUp, keywords: "financeiro vendas gado" },
  { label: "Parcelas", href: "/parcelas", icon: Receipt, keywords: "financeiro pagar receber vencimento" },
  { label: "Parceiros", href: "/parceiros", icon: Users, keywords: "compradores vendedores fornecedores" },
  { label: "Relatórios e Cotações", href: "/relatorios", icon: FileText, keywords: "bi cotacao arroba boi milho soja" },
  { label: "Relatório GEDAVE (Declaração de Rebanho)", href: "/relatorios/gedave", icon: ShieldCheck, keywords: "gedave declaracao rebanho faixa etaria brucelose gta maio novembro" },
  { label: "Configurações", href: "/configuracoes", icon: Settings, keywords: "fazenda vacinas sistema" },
];

interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandMenu({ open, onOpenChange }: CommandMenuProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<GlobalSearchResult>({
    animais: [],
    parceiros: [],
    itensEstoque: [],
  });

  // Atalho global Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  // Limpa busca ao fechar
  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults({ animais: [], parceiros: [], itensEstoque: [] });
      setSearching(false);
    }
  }, [open]);

  // Busca no banco com debounce
  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2) {
      setResults({ animais: [], parceiros: [], itensEstoque: [] });
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);

    const timer = setTimeout(async () => {
      const data = await searchGlobal(trimmed);
      if (!cancelled) {
        setResults(data);
        setSearching(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  const navigate = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  const hasDynamicResults =
    results.animais.length > 0 ||
    results.parceiros.length > 0 ||
    results.itensEstoque.length > 0;

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Busca rápida"
      description="Busque animais por brinco ou nome, parceiros, insumos ou navegue entre páginas."
    >
      <CommandInput
        placeholder="Buscar brinco, animal, parceiro, insumo ou página..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {searching ? (
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Buscando no banco de dados...
            </span>
          ) : (
            "Nenhum resultado encontrado."
          )}
        </CommandEmpty>

        {searching && hasDynamicResults && (
          <div className="flex items-center gap-2 px-3 py-1.5 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Atualizando resultados...
          </div>
        )}

        {results.animais.length > 0 && (
          <CommandGroup heading="Animais">
            {results.animais.map((animal) => (
              <CommandItem
                key={`animal-${animal.id}`}
                value={`animal ${animal.brinco} ${animal.nome ?? ""}`}
                onSelect={() => navigate(`/animais/${animal.id}`)}
              >
                <Beef className="h-4 w-4 text-primary" />
                <span className="font-medium">{animal.brinco}</span>
                {animal.nome && (
                  <span className="text-muted-foreground">— {animal.nome}</span>
                )}
                <Badge variant="outline" className="ml-auto text-[10px] capitalize">
                  {animal.status.toLowerCase()}
                </Badge>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results.parceiros.length > 0 && (
          <CommandGroup heading="Parceiros">
            {results.parceiros.map((parceiro) => (
              <CommandItem
                key={`parceiro-${parceiro.id}`}
                value={`parceiro ${parceiro.nome} ${parceiro.tipo}`}
                onSelect={() => navigate("/parceiros")}
              >
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>{parceiro.nome}</span>
                <Badge variant="secondary" className="ml-auto text-[10px] capitalize">
                  {parceiro.tipo}
                </Badge>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results.itensEstoque.length > 0 && (
          <CommandGroup heading="Insumos e Farmácia">
            {results.itensEstoque.map((item) => (
              <CommandItem
                key={`item-${item.id}`}
                value={`estoque ${item.nome} ${item.categoria}`}
                onSelect={() =>
                  navigate(
                    item.categoria === "SANITARIO"
                      ? "/sanitario/estoque"
                      : `/insumos/catalogo/${item.id}`
                  )
                }
              >
                {item.categoria === "SANITARIO" ? (
                  <Pill className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Package className="h-4 w-4 text-muted-foreground" />
                )}
                <span>{item.nome}</span>
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                  {item.estoque_atual} {item.unidade_medida}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {hasDynamicResults && <CommandSeparator />}

        <CommandGroup heading="Ações Rápidas">
          {QUICK_ACTIONS.map((action) => (
            <CommandItem
              key={action.href}
              value={`${action.label} ${action.keywords}`}
              onSelect={() => navigate(action.href)}
            >
              <action.icon className="h-4 w-4 text-primary" />
              <span>{action.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Navegação">
          {PAGES.map((page) => (
            <CommandItem
              key={page.href}
              value={`${page.label} ${page.keywords}`}
              onSelect={() => navigate(page.href)}
            >
              <page.icon className="h-4 w-4 text-muted-foreground" />
              <span>{page.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
