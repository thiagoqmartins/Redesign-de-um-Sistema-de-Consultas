import { NextResponse } from "next/server";
import { ensureLoaded, registrarSolicitacao } from "@/lib/store";

export async function POST(req: Request) {
  await ensureLoaded();
  const body = await req.json().catch(() => ({}));
  const { nome, email, usuarioDesejado, justificativa } = body as Record<string, string>;
  if (!nome || !email || !usuarioDesejado) {
    return NextResponse.json(
      { erro: "Informe nome, e-mail e o usuário desejado." },
      { status: 400 },
    );
  }
  const item = registrarSolicitacao({
    nome,
    email,
    usuarioDesejado,
    justificativa: justificativa || "",
  });
  // Simulação: o pedido fica registrado em memória para aprovação de um administrador.
  return NextResponse.json({
    ok: true,
    mensagem:
      "Solicitação registrada. Um administrador irá analisar o pedido e liberar o acesso.",
    protocolo: `SOL-${String(item.id).padStart(4, "0")}`,
  });
}
