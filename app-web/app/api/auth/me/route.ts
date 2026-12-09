import { NextResponse } from "next/server";
import { getSessao } from "@/lib/api-auth";

export async function GET() {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  return NextResponse.json({ usuario: sessao });
}
