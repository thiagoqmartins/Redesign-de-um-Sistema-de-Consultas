import { NextResponse } from "next/server";
import { getSessao } from "@/lib/api-auth";
import { ensureLoaded, getStats } from "@/lib/store";

/** GET /api/admin/stats — estatísticas gerais (exige login). */
export async function GET() {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  await ensureLoaded();
  return NextResponse.json(getStats());
}
