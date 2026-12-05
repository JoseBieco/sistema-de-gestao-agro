"use server";

import { prisma } from "@/lib/prisma";

export interface ShellNotification {
  id: string;
  title: string;
  description: string;
  href: string;
  severity: "danger" | "warning" | "info";
  count: number;
}

export interface ShellAlertsResult {
  vacinasAtrasadas: number;
  parcelasAtrasadas: number;
  totalBadge: number;
  notifications: ShellNotification[];
}

export async function getShellAlerts(): Promise<ShellAlertsResult> {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const next7Days = new Date(startOfToday);
    next7Days.setDate(next7Days.getDate() + 7);

    const next15Days = new Date(startOfToday);
    next15Days.setDate(next15Days.getDate() + 15);

    const [
      vacinasAtrasadas,
      vacinasProximas,
      parcelasAtrasadas,
      parcelasProximas,
      partosProximos,
    ] = await Promise.all([
      prisma.agendaVacina.count({
        where: {
          status: "pendente",
          data_prevista: { lt: startOfToday },
        },
      }),
      prisma.agendaVacina.count({
        where: {
          status: "pendente",
          data_prevista: { gte: startOfToday, lte: next7Days },
        },
      }),
      prisma.parcela.count({
        where: {
          status: { in: ["pendente", "atrasado"] },
          data_vencimento: { lt: startOfToday },
        },
      }),
      prisma.parcela.count({
        where: {
          status: "pendente",
          data_vencimento: { gte: startOfToday, lte: next7Days },
        },
      }),
      prisma.cicloReprodutivo.count({
        where: {
          ativo: true,
          status: "prenha",
          data_prevista_parto: { gte: startOfToday, lte: next15Days },
        },
      }),
    ]);

    const notifications: ShellNotification[] = [];

    if (vacinasAtrasadas > 0) {
      notifications.push({
        id: "vacinas-atrasadas",
        title: "Vacinas atrasadas",
        description: `${vacinasAtrasadas} aplicaç${vacinasAtrasadas === 1 ? "ão vencida" : "ões vencidas"} aguardando baixa`,
        href: "/vacinas",
        severity: "danger",
        count: vacinasAtrasadas,
      });
    }

    if (parcelasAtrasadas > 0) {
      notifications.push({
        id: "parcelas-atrasadas",
        title: "Parcelas vencidas",
        description: `${parcelasAtrasadas} parcela${parcelasAtrasadas === 1 ? "" : "s"} com vencimento em atraso`,
        href: "/parcelas",
        severity: "danger",
        count: parcelasAtrasadas,
      });
    }

    if (vacinasProximas > 0) {
      notifications.push({
        id: "vacinas-proximas",
        title: "Vacinas nos próximos 7 dias",
        description: `${vacinasProximas} aplicaç${vacinasProximas === 1 ? "ão prevista" : "ões previstas"} esta semana`,
        href: "/vacinas",
        severity: "warning",
        count: vacinasProximas,
      });
    }

    if (parcelasProximas > 0) {
      notifications.push({
        id: "parcelas-proximas",
        title: "Parcelas vencendo esta semana",
        description: `${parcelasProximas} parcela${parcelasProximas === 1 ? "" : "s"} vence${parcelasProximas === 1 ? "" : "m"} nos próximos 7 dias`,
        href: "/parcelas",
        severity: "warning",
        count: parcelasProximas,
      });
    }

    if (partosProximos > 0) {
      notifications.push({
        id: "partos-proximos",
        title: "Partos previstos em breve",
        description: `${partosProximos} matriz${partosProximos === 1 ? "" : "es"} com previsão nos próximos 15 dias`,
        href: "/reproducao",
        severity: "info",
        count: partosProximos,
      });
    }

    const totalBadge = vacinasAtrasadas + parcelasAtrasadas + vacinasProximas + parcelasProximas + partosProximos;

    return {
      vacinasAtrasadas,
      parcelasAtrasadas,
      totalBadge,
      notifications,
    };
  } catch (error) {
    console.error("Erro ao carregar alertas do header:", error);
    return {
      vacinasAtrasadas: 0,
      parcelasAtrasadas: 0,
      totalBadge: 0,
      notifications: [],
    };
  }
}

export interface GlobalSearchResult {
  animais: { id: string; brinco: string; nome: string | null; status: string }[];
  parceiros: { id: string; nome: string; tipo: string }[];
  itensEstoque: {
    id: string;
    nome: string;
    categoria: string;
    estoque_atual: number;
    unidade_medida: string;
  }[];
}

export async function searchGlobal(rawQuery: string): Promise<GlobalSearchResult> {
  const query = rawQuery.trim();
  if (query.length < 2) {
    return { animais: [], parceiros: [], itensEstoque: [] };
  }

  try {
    const [animais, parceiros, itens] = await Promise.all([
      prisma.animal.findMany({
        where: {
          OR: [
            { brinco: { contains: query, mode: "insensitive" } },
            { nome: { contains: query, mode: "insensitive" } },
          ],
        },
        select: { id: true, brinco: true, nome: true, status: true },
        orderBy: { brinco: "asc" },
        take: 6,
      }),
      prisma.parceiro.findMany({
        where: {
          nome: { contains: query, mode: "insensitive" },
        },
        select: { id: true, nome: true, tipo: true },
        orderBy: { nome: "asc" },
        take: 5,
      }),
      prisma.itemEstoque.findMany({
        where: {
          nome: { contains: query, mode: "insensitive" },
        },
        select: {
          id: true,
          nome: true,
          categoria: true,
          estoque_atual: true,
          unidade_medida: true,
        },
        orderBy: { nome: "asc" },
        take: 5,
      }),
    ]);

    return {
      animais,
      parceiros,
      itensEstoque: itens.map((item) => ({
        ...item,
        estoque_atual: Number(item.estoque_atual),
      })),
    };
  } catch (error) {
    console.error("Erro na busca global:", error);
    return { animais: [], parceiros: [], itensEstoque: [] };
  }
}
