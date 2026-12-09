import { NextResponse } from "next/server";
import { getSessao } from "@/lib/api-auth";
import { podeAdministrar } from "@/lib/auth";
import {
  atualizarConsulta,
  ensureLoaded,
  getConsultas,
  registrarHistorico,
} from "@/lib/store";

/**
 * POST /api/admin/sap-sync — simulação da integração SAP (só administrador).
 * Passos simulados: conectar ao SAP, buscar consultas, atualizar a base e
 * encerrar as concluídas. Nenhuma chamada real ao SAP é feita.
 */
export async function POST() {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  if (!podeAdministrar(sessao.nivel)) {
    return NextResponse.json({ erro: "Acesso restrito ao administrador." }, { status: 403 });
  }
  await ensureLoaded();

  const log: string[] = [];
  const consultas = getConsultas();
  const aguardandoSap = consultas.filter((c) => c.status === "Aguardando SAP");
  const emExecucao = consultas.filter((c) => c.status === "Em execução" && c.progresso >= 90);

  log.push("1/5 · Conectando ao SAP (simulação)… conexão estabelecida (RFC simulado).");
  log.push(`2/5 · Buscando consultas no SAP… ${aguardandoSap.length} consulta(s) com status "Aguardando SAP" encontrada(s).`);
  log.push(`3/5 · Atualizando a base local… ${aguardandoSap.length} registro(s) marcado(s) como "Em execução".`);
  log.push(`4/5 · Encerrando consultas concluídas… ${emExecucao.length} consulta(s) com progresso ≥ 90% encerrada(s) no SAP.`);
  log.push("5/5 · Sincronização concluída sem erros.");

  for (const c of aguardandoSap) {
    await atualizarConsulta(c.id, { status: "Em execução" });
    await registrarHistorico(c.id, "Integração SAP", "SAP", "Status atualizado para \"Em execução\" pela sincronização com o SAP (simulação).");
  }
  for (const c of emExecucao) {
    await atualizarConsulta(c.id, { status: "Concluída", progresso: 100 });
    await registrarHistorico(c.id, "Integração SAP", "SAP", "Consulta encerrada no SAP e marcada como \"Concluída\" (simulação).");
  }

  return NextResponse.json({
    ok: true,
    log,
    resumo: {
      atualizadas: aguardandoSap.length,
      encerradas: emExecucao.length,
      total: consultas.length,
    },
  });
}
