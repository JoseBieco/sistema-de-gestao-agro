import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/app-shell";
import { GedaveReportClient } from "@/components/reports/gedave-report-client";
import type { GedaveAnimalInput } from "@/lib/utils/gedave";

export default async function GedaveReportPage() {
  const [fazenda, animais] = await Promise.all([
    prisma.fazenda.findFirst({ orderBy: { created_at: "asc" } }),
    prisma.animal.findMany({
      include: {
        raca: { select: { nome: true } },
        local: { select: { nome: true } },
        agenda_vacinas: {
          where: { status: "aplicada" },
          include: { tipo_vacina: { select: { nome: true, apenas_femeas: true } } },
        },
      },
      orderBy: { brinco: "asc" },
    }),
  ]);

  const serializedAnimais: GedaveAnimalInput[] = animais.map((a) => {
    const bruceloseRegistro = a.agenda_vacinas.find((v) =>
      v.tipo_vacina?.nome?.toLowerCase().includes("brucelose")
    );

    return {
      id: a.id,
      brinco: a.brinco,
      nome: a.nome,
      sexo: a.sexo,
      origem: a.origem,
      status: a.status,
      data_nascimento: a.data_nascimento ? a.data_nascimento.toISOString() : null,
      data_status: a.data_status ? a.data_status.toISOString() : null,
      motivo_morte: a.motivo_morte,
      created_at: a.created_at.toISOString(),
      raca_nome: a.raca?.nome ?? null,
      local_nome: a.local?.nome ?? null,
      brucelose_aplicada: Boolean(bruceloseRegistro),
      brucelose_data: bruceloseRegistro?.data_aplicacao
        ? bruceloseRegistro.data_aplicacao.toISOString()
        : null,
    };
  });

  const serializedFazenda = fazenda
    ? {
        nome: fazenda.nome,
        cnpj: fazenda.cnpj,
        ie: fazenda.ie,
        endereco: fazenda.endereco,
        cidade: fazenda.cidade,
        estado: fazenda.estado,
      }
    : null;

  return (
    <AppShell title="Declaração de Rebanho (GEDAVE)">
      <GedaveReportClient
        fazenda={serializedFazenda}
        animais={serializedAnimais}
      />
    </AppShell>
  );
}
