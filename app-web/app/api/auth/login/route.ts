import { NextResponse } from "next/server";
import { COOKIE_NAME, criarSessao, verificarSenha } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { username, senha } = body as { username?: string; senha?: string };
  if (!username || !senha) {
    return NextResponse.json({ erro: "Informe usuário e senha." }, { status: 400 });
  }
  const sessao = verificarSenha(username.trim().toLowerCase(), senha);
  if (!sessao) {
    return NextResponse.json({ erro: "Usuário ou senha inválidos." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true, usuario: sessao });
  res.cookies.set(COOKIE_NAME, criarSessao(sessao), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 12 * 60 * 60,
  });
  return res;
}
