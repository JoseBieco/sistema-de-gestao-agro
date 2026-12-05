import { differenceInMonths, endOfDay, startOfDay } from "date-fns";

export type GedaveFaixaKey =
  | "0_2"
  | "3_8"
  | "9_12"
  | "13_24"
  | "25_36"
  | "36_plus"
  | "sem_data";

export interface GedaveFaixaConfig {
  key: GedaveFaixaKey;
  label: string;
  shortLabel: string;
  minMonths: number | null;
  maxMonths: number | null;
  hint?: string;
}

export const GEDAVE_FAIXAS: GedaveFaixaConfig[] = [
  {
    key: "0_2",
    label: "0 a 2 meses",
    shortLabel: "0–2m",
    minMonths: 0,
    maxMonths: 2,
    hint: "Faixa exclusiva para lançamento de nascimentos",
  },
  {
    key: "3_8",
    label: "3 a 8 meses",
    shortLabel: "3–8m",
    minMonths: 3,
    maxMonths: 8,
    hint: "Janela obrigatória de vacinação contra Brucelose (fêmeas)",
  },
  {
    key: "9_12",
    label: "9 a 12 meses",
    shortLabel: "9–12m",
    minMonths: 9,
    maxMonths: 12,
  },
  {
    key: "13_24",
    label: "13 a 24 meses",
    shortLabel: "13–24m",
    minMonths: 13,
    maxMonths: 24,
  },
  {
    key: "25_36",
    label: "25 a 36 meses",
    shortLabel: "25–36m",
    minMonths: 25,
    maxMonths: 36,
  },
  {
    key: "36_plus",
    label: "Acima de 36 meses",
    shortLabel: ">36m",
    minMonths: 37,
    maxMonths: null,
  },
];

export interface GedaveAnimalInput {
  id: string;
  brinco: string;
  nome: string | null;
  sexo: string;
  origem: string;
  status: string;
  data_nascimento: string | null;
  data_status: string | null;
  motivo_morte: string | null;
  created_at: string;
  raca_nome: string | null;
  local_nome: string | null;
  brucelose_aplicada: boolean;
  brucelose_data: string | null;
}

export interface GedaveAnimalView extends GedaveAnimalInput {
  idade_meses: number | null;
  faixa: GedaveFaixaKey;
}

export interface GedaveRowSummary {
  faixa: GedaveFaixaKey;
  label: string;
  hint?: string;
  saldoMachos: number;
  saldoFemeas: number;
  saldoTotal: number;
  nascimentosMachos: number;
  nascimentosFemeas: number;
  mortesMachos: number;
  mortesFemeas: number;
  compras: number;
  vendas: number;
  animaisSaldo: GedaveAnimalView[];
  animaisNascimentos: GedaveAnimalView[];
  animaisMortes: GedaveAnimalView[];
  animaisCompras: GedaveAnimalView[];
  animaisVendas: GedaveAnimalView[];
}

export interface GedaveReportSummary {
  rows: GedaveRowSummary[];
  semDataRow: GedaveRowSummary;
  totais: {
    saldoMachos: number;
    saldoFemeas: number;
    saldoTotal: number;
    nascimentosMachos: number;
    nascimentosFemeas: number;
    nascimentosTotal: number;
    mortesMachos: number;
    mortesFemeas: number;
    mortesTotal: number;
    comprasTotal: number;
    vendasTotal: number;
  };
  brucelose: {
    femeasNaJanela: GedaveAnimalView[];
    pendentesNaJanela: GedaveAnimalView[];
    riscoBloqueioEvolucao: GedaveAnimalView[];
    vacinadasTotal: number;
  };
  semDataNascimento: GedaveAnimalView[];
}

export function classifyGedaveFaixa(
  dataNascimento: string | null,
  referenceDate: Date
): { faixa: GedaveFaixaKey; idadeMeses: number | null } {
  if (!dataNascimento) {
    return { faixa: "sem_data", idadeMeses: null };
  }

  const birth = new Date(dataNascimento);
  if (Number.isNaN(birth.getTime())) {
    return { faixa: "sem_data", idadeMeses: null };
  }

  const meses = Math.max(0, differenceInMonths(referenceDate, birth));

  if (meses <= 2) return { faixa: "0_2", idadeMeses: meses };
  if (meses <= 8) return { faixa: "3_8", idadeMeses: meses };
  if (meses <= 12) return { faixa: "9_12", idadeMeses: meses };
  if (meses <= 24) return { faixa: "13_24", idadeMeses: meses };
  if (meses <= 36) return { faixa: "25_36", idadeMeses: meses };
  return { faixa: "36_plus", idadeMeses: meses };
}

function createEmptyRow(config: GedaveFaixaConfig): GedaveRowSummary {
  return {
    faixa: config.key,
    label: config.label,
    hint: config.hint,
    saldoMachos: 0,
    saldoFemeas: 0,
    saldoTotal: 0,
    nascimentosMachos: 0,
    nascimentosFemeas: 0,
    mortesMachos: 0,
    mortesFemeas: 0,
    compras: 0,
    vendas: 0,
    animaisSaldo: [],
    animaisNascimentos: [],
    animaisMortes: [],
    animaisCompras: [],
    animaisVendas: [],
  };
}

export function buildGedaveReport(
  animais: GedaveAnimalInput[],
  periodStart: Date,
  referenceDate: Date
): GedaveReportSummary {
  const start = startOfDay(periodStart);
  const end = endOfDay(referenceDate);

  const rowMap = new Map<GedaveFaixaKey, GedaveRowSummary>();
  GEDAVE_FAIXAS.forEach((f) => rowMap.set(f.key, createEmptyRow(f)));
  const semDataRow = createEmptyRow({
    key: "sem_data",
    label: "Sem data de nascimento",
    shortLabel: "S/ data",
    minMonths: null,
    maxMonths: null,
    hint: "Cadastre a data de nascimento para classificar corretamente no GEDAVE",
  });
  rowMap.set("sem_data", semDataRow);

  const femeasNaJanela: GedaveAnimalView[] = [];
  const pendentesNaJanela: GedaveAnimalView[] = [];
  const riscoBloqueioEvolucao: GedaveAnimalView[] = [];
  let vacinadasTotal = 0;
  const semDataNascimento: GedaveAnimalView[] = [];

  for (const animal of animais) {
    const status = (animal.status || "").toUpperCase();
    const sexo = (animal.sexo || "").toUpperCase();
    const origem = (animal.origem || "").toLowerCase();
    const isMacho = sexo === "M";
    const isFemea = sexo === "F";

    const birthDate = animal.data_nascimento
      ? new Date(animal.data_nascimento)
      : null;
    const statusDate = animal.data_status ? new Date(animal.data_status) : null;
    const createdDate = new Date(animal.created_at);

    // 1) SALDO NA DATA DE REFERÊNCIA:
    // - Não nasceu depois da data de corte
    // - Se ativo: entra no saldo (desde que já existisse até a data de corte)
    // - Se vendido/morto: entra no saldo retroativo apenas se a baixa ocorreu DEPOIS da data de corte
    const existedAtRef = birthDate
      ? birthDate.getTime() <= end.getTime()
      : createdDate.getTime() <= end.getTime();

    const activeAtRef =
      existedAtRef &&
      (status === "ATIVO" ||
        ((status === "VENDIDO" || status === "MORTO") &&
          statusDate !== null &&
          statusDate.getTime() > end.getTime()));

    if (activeAtRef) {
      const { faixa, idadeMeses } = classifyGedaveFaixa(
        animal.data_nascimento,
        end
      );
      const view: GedaveAnimalView = {
        ...animal,
        idade_meses: idadeMeses,
        faixa,
      };
      const row = rowMap.get(faixa)!;

      if (isMacho) row.saldoMachos += 1;
      else if (isFemea) row.saldoFemeas += 1;
      row.saldoTotal += 1;
      row.animaisSaldo.push(view);

      if (faixa === "sem_data") {
        semDataNascimento.push(view);
      }

      // Verificação sanitária de Brucelose (fêmeas bovinas)
      if (isFemea) {
        if (animal.brucelose_aplicada) {
          vacinadasTotal += 1;
        }
        if (faixa === "3_8") {
          femeasNaJanela.push(view);
          if (!animal.brucelose_aplicada) {
            pendentesNaJanela.push(view);
          }
        } else if (
          faixa === "9_12" ||
          faixa === "13_24" ||
          faixa === "25_36" ||
          faixa === "36_plus"
        ) {
          if (!animal.brucelose_aplicada) {
            riscoBloqueioEvolucao.push(view);
          }
        }
      }
    }

    // 2) NASCIMENTOS NO PERÍODO (sempre lançados na faixa 0 a 2 meses conforme regra GEDAVE)
    if (
      origem === "nascido" &&
      birthDate &&
      birthDate.getTime() >= start.getTime() &&
      birthDate.getTime() <= end.getTime()
    ) {
      const row02 = rowMap.get("0_2")!;
      const view: GedaveAnimalView = {
        ...animal,
        idade_meses: Math.max(0, differenceInMonths(end, birthDate)),
        faixa: "0_2",
      };
      if (isMacho) row02.nascimentosMachos += 1;
      else if (isFemea) row02.nascimentosFemeas += 1;
      row02.animaisNascimentos.push(view);
    }

    // 3) MORTALIDADE NO PERÍODO (descontada na faixa etária em que o animal estava no óbito)
    if (status === "MORTO") {
      const deathRef = statusDate ?? createdDate;
      if (
        deathRef.getTime() >= start.getTime() &&
        deathRef.getTime() <= end.getTime()
      ) {
        const { faixa, idadeMeses } = classifyGedaveFaixa(
          animal.data_nascimento,
          deathRef
        );
        const row = rowMap.get(faixa)!;
        const view: GedaveAnimalView = {
          ...animal,
          idade_meses: idadeMeses,
          faixa,
        };
        if (isMacho) row.mortesMachos += 1;
        else if (isFemea) row.mortesFemeas += 1;
        row.animaisMortes.push(view);
      }
    }

    // 4) COMERCIALIZAÇÃO / TRÂNSITO (e-GTA) NO PERÍODO
    if (
      origem === "comprado" &&
      createdDate.getTime() >= start.getTime() &&
      createdDate.getTime() <= end.getTime()
    ) {
      const { faixa, idadeMeses } = classifyGedaveFaixa(
        animal.data_nascimento,
        createdDate
      );
      const row = rowMap.get(faixa)!;
      row.compras += 1;
      row.animaisCompras.push({
        ...animal,
        idade_meses: idadeMeses,
        faixa,
      });
    }

    if (status === "VENDIDO") {
      const saleRef = statusDate ?? createdDate;
      if (
        saleRef.getTime() >= start.getTime() &&
        saleRef.getTime() <= end.getTime()
      ) {
        const { faixa, idadeMeses } = classifyGedaveFaixa(
          animal.data_nascimento,
          saleRef
        );
        const row = rowMap.get(faixa)!;
        row.vendas += 1;
        row.animaisVendas.push({
          ...animal,
          idade_meses: idadeMeses,
          faixa,
        });
      }
    }
  }

  const rows = GEDAVE_FAIXAS.map((f) => rowMap.get(f.key)!);
  const allRows = [...rows, semDataRow];

  const totais = allRows.reduce(
    (acc, r) => ({
      saldoMachos: acc.saldoMachos + r.saldoMachos,
      saldoFemeas: acc.saldoFemeas + r.saldoFemeas,
      saldoTotal: acc.saldoTotal + r.saldoTotal,
      nascimentosMachos: acc.nascimentosMachos + r.nascimentosMachos,
      nascimentosFemeas: acc.nascimentosFemeas + r.nascimentosFemeas,
      nascimentosTotal:
        acc.nascimentosTotal + r.nascimentosMachos + r.nascimentosFemeas,
      mortesMachos: acc.mortesMachos + r.mortesMachos,
      mortesFemeas: acc.mortesFemeas + r.mortesFemeas,
      mortesTotal: acc.mortesTotal + r.mortesMachos + r.mortesFemeas,
      comprasTotal: acc.comprasTotal + r.compras,
      vendasTotal: acc.vendasTotal + r.vendas,
    }),
    {
      saldoMachos: 0,
      saldoFemeas: 0,
      saldoTotal: 0,
      nascimentosMachos: 0,
      nascimentosFemeas: 0,
      nascimentosTotal: 0,
      mortesMachos: 0,
      mortesFemeas: 0,
      mortesTotal: 0,
      comprasTotal: 0,
      vendasTotal: 0,
    }
  );

  return {
    rows,
    semDataRow,
    totais,
    brucelose: {
      femeasNaJanela,
      pendentesNaJanela,
      riscoBloqueioEvolucao,
      vacinadasTotal,
    },
    semDataNascimento,
  };
}
