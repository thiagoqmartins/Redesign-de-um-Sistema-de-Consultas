import { NextResponse } from "next/server";
import { getSessao } from "@/lib/api-auth";
import { podeReordenar } from "@/lib/auth";
import { ensureLoaded, reordenar } from "@/lib/store";

/** PATCH /api/consultas/ordem { ids: number[] } — só moderador/admin. */
export async function PATCH(req: Request) {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  if (!podeReordenar(sessao.nivel)) {
    return NextResponse.json({ erro: "Sem permissão para reordenar a fila." }, { status: 403 });
  }
  await ensureLoaded();
  const body = await req.json().catch(() => ({}));
  const ids = (body as { ids?: unknown }).ids;
  if (!Array.isArray(ids) || ids.some((i) => typeof i !== "number")) {
    return NextResponse.json({ erro: "Envie a lista ordenada de ids." }, { status: 400 });
  }
  await reordenar(ids as number[]);
  return NextResponse.json({ ok: true });
}
