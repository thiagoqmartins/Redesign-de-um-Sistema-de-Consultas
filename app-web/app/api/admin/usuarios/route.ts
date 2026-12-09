import { NextResponse } from "next/server";
import { getSessao } from "@/lib/api-auth";
import { podeAdministrar } from "@/lib/auth";
import { ensureLoaded, getSolicitacoes, getUsuarios } from "@/lib/store";

/** GET /api/admin/usuarios — só administrador. */
export async function GET() {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  if (!podeAdministrar(sessao.nivel)) {
    return NextResponse.json({ erro: "Acesso restrito ao administrador." }, { status: 403 });
  }
  await ensureLoaded();
  return NextResponse.json({ usuarios: getUsuarios(), solicitacoes: getSolicitacoes() });
}
