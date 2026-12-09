import { NextResponse } from "next/server";
import { getSessao } from "@/lib/api-auth";
import { podeReordenar } from "@/lib/auth";
import {
  atualizarConsulta,
  ensureLoaded,
  getConsulta,
  getHistorico,
  registrarHistorico,
} from "@/lib/store";

/** GET /api/consultas/[id] — detalhe + histórico. */
export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  await ensureLoaded();
  const consulta = getConsulta(Number(params.id));
  if (!consulta) return NextResponse.json({ erro: "Consulta não encontrada." }, { status: 404 });
  return NextResponse.json({ consulta, historico: getHistorico(consulta.id) });
}

/** PATCH /api/consultas/[id] — atualiza status, prioridade, tipo, progresso, responsável. */
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  if (!podeReordenar(sessao.nivel)) {
    return NextResponse.json({ erro: "Sem permissão para alterar consultas." }, { status: 403 });
  }
  await ensureLoaded();
  const body = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = {};
  const campos = ["status", "prioridade", "tipoAtividade", "progresso", "responsavel", "previsao"];
  for (const campo of campos) {
    if (body[campo] !== undefined) patch[campo] = body[campo];
  }
  if (typeof patch.progresso === "number") {
    patch.progresso = Math.max(0, Math.min(100, Math.round(patch.progresso as number)));
  }
  const atualizada = await atualizarConsulta(Number(params.id), patch as never);
  if (!atualizada) return NextResponse.json({ erro: "Consulta não encontrada." }, { status: 404 });
  await registrarHistorico(
    atualizada.id,
    sessao.nome,
    "Atualização",
    `Campos atualizados: ${Object.keys(patch).join(", ")}.`,
  );
  return NextResponse.json({ consulta: atualizada });
}
