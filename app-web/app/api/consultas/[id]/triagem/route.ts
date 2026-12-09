import { NextResponse } from "next/server";
import { getSessao } from "@/lib/api-auth";
import { podeReordenar } from "@/lib/auth";
import { classificarAutomaticamente } from "@/lib/classify";
import {
  atualizarConsulta,
  ensureLoaded,
  getConsulta,
  registrarHistorico,
} from "@/lib/store";

/**
 * POST /api/consultas/[id]/triagem
 * Body: { modo: "automatica" } — classifica por regras de palavras-chave; ou
 * { modo: "manual", tipoAtividade, prioridade, status?, responsavel? }.
 * Só moderador/admin.
 */
export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  if (!podeReordenar(sessao.nivel)) {
    return NextResponse.json({ erro: "Sem permissão para triar consultas." }, { status: 403 });
  }
  await ensureLoaded();
  const consulta = getConsulta(Number(params.id));
  if (!consulta) return NextResponse.json({ erro: "Consulta não encontrada." }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  let tipo = body.tipoAtividade as string | undefined;
  let prioridade = body.prioridade as string | undefined;
  let status = body.status as string | undefined;
  let detalhe = "";

  if (body.modo === "automatica") {
    const c = classificarAutomaticamente(consulta.titulo, consulta.descricao);
    tipo = c.tipo;
    prioridade = c.prioridade;
    status = "Em triagem";
    detalhe = `Triagem automática (simulação): classificada como "${c.tipo}" com prioridade ${c.prioridade} pela regra ${c.regra}.`;
  } else {
    if (!tipo || !prioridade) {
      return NextResponse.json(
        { erro: "Informe tipoAtividade e prioridade para a triagem manual." },
        { status: 400 },
      );
    }
    status = status || "Em triagem";
    detalhe = `Triagem manual: classificada como "${tipo}" com prioridade ${prioridade} e encaminhada (${status}).`;
  }

  const atualizada = await atualizarConsulta(consulta.id, {
    tipoAtividade: tipo as never,
    prioridade: prioridade as never,
    status: status as never,
    responsavel: (body.responsavel as string) || consulta.responsavel,
  });
  await registrarHistorico(consulta.id, sessao.nome, "Triagem", detalhe);
  return NextResponse.json({ consulta: atualizada, detalhe });
}
