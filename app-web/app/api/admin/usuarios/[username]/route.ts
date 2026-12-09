import { NextResponse } from "next/server";
import { getSessao } from "@/lib/api-auth";
import { podeAdministrar } from "@/lib/auth";
import { atualizarUsuario, ensureLoaded } from "@/lib/store";

/** PATCH /api/admin/usuarios/[username] { nivel?, ativo? } — só administrador. */
export async function PATCH(
  req: Request,
  { params }: { params: { username: string } },
) {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  if (!podeAdministrar(sessao.nivel)) {
    return NextResponse.json({ erro: "Acesso restrito ao administrador." }, { status: 403 });
  }
  await ensureLoaded();
  const body = await req.json().catch(() => ({}));
  const atualizado = await atualizarUsuario(decodeURIComponent(params.username), {
    nivel: body.nivel,
    ativo: body.ativo,
  });
  if (!atualizado) return NextResponse.json({ erro: "Usuário não encontrado." }, { status: 404 });
  return NextResponse.json({ usuario: atualizado });
}
