import { NextResponse } from "next/server";
import { getSessao } from "@/lib/api-auth";
import { ensureLoaded, getConsultas, getHistorico } from "@/lib/store";

/** GET /api/consultas?q=&origem=&status=&prioridade= — exige login. */
export async function GET(req: Request) {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  await ensureLoaded();
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").toLowerCase();
  const origem = searchParams.get("origem") || "";
  const status = searchParams.get("status") || "";
  const prioridade = searchParams.get("prioridade") || "";

  let lista = getConsultas();
  if (q) {
    lista = lista.filter((c) =>
      [c.numero, c.titulo, c.cliente, c.projeto, c.responsavel, c.descricao]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }
  if (origem) lista = lista.filter((c) => c.origem === origem);
  if (status) lista = lista.filter((c) => c.status === status);
  if (prioridade) lista = lista.filter((c) => c.prioridade === prioridade);

  return NextResponse.json({ total: lista.length, consultas: lista });
}
