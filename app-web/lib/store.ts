import { getPool, usaBanco } from "./db";
import { gerarConsultas, gerarHistorico, gerarUsuarios } from "./seed";
import type {
  Consulta,
  HistoricoItem,
  NivelAcesso,
  SolicitacaoAcesso,
  Usuario,
} from "./types";

/**
 * Camada de dados.
 * - Com DATABASE_URL: carrega do Postgres na primeira leitura (lazy) e
 *   persiste as alterações no banco.
 * - Sem DATABASE_URL: usa o seed em memória (determinístico, 128 consultas).
 */
let consultas: Consulta[] = [];
let historico: HistoricoItem[] = [];
let usuarios: Usuario[] = [];
let solicitacoes: SolicitacaoAcesso[] = [];
let carregado = false;
let proximoHistoricoId = 1;
let proximaSolicitacaoId = 1;

function initMemoria() {
  consultas = gerarConsultas();
  historico = gerarHistorico(consultas);
  usuarios = gerarUsuarios();
  solicitacoes = [];
  proximoHistoricoId = historico.length + 1;
  proximaSolicitacaoId = 1;
  carregado = true;
}

async function carregarDoBanco(): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  try {
    const res = await pool.query(
      "SELECT * FROM consultas ORDER BY ordem ASC",
    );
    if (res.rows.length === 0) return false;
    consultas = res.rows.map((r) => ({
      id: r.id,
      numero: r.numero,
      titulo: r.titulo,
      descricao: r.descricao,
      cliente: r.cliente,
      projeto: r.projeto,
      origem: r.origem,
      tipoAtividade: r.tipo_atividade,
      status: r.status,
      prioridade: r.prioridade,
      progresso: r.progresso,
      responsavel: r.responsavel,
      dataCriacao: new Date(r.data_criacao).toISOString().slice(0, 10),
      previsao: new Date(r.previsao).toISOString().slice(0, 10),
      ordem: r.ordem,
    }));
    const h = await pool.query("SELECT * FROM historico ORDER BY id ASC");
    historico = h.rows.map((r) => ({
      id: r.id,
      consultaId: r.consulta_id,
      data: new Date(r.data).toISOString(),
      autor: r.autor,
      acao: r.acao,
      detalhe: r.detalhe,
    }));
    proximoHistoricoId = historico.length
      ? Math.max(...historico.map((x) => x.id)) + 1
      : 1;
    const u = await pool.query("SELECT * FROM usuarios ORDER BY username ASC");
    usuarios = u.rows.map((r) => ({
      username: r.username,
      nome: r.nome,
      email: r.email,
      nivel: r.nivel,
      ativo: r.ativo,
      criadoEm: new Date(r.criado_em).toISOString().slice(0, 10),
    }));
    carregado = true;
    return true;
  } catch (err) {
    console.error("[store] falha ao carregar do Postgres, usando memória:", (err as Error).message);
    return false;
  }
}

export async function ensureLoaded() {
  if (carregado) return;
  if (usaBanco()) {
    const ok = await carregarDoBanco();
    if (!ok) initMemoria();
  } else {
    initMemoria();
  }
}

/** Recarrega o seed (memória ou banco) — usado pela rota de seed do admin. */
export function resetSeed() {
  initMemoria();
}

export function getConsultas(): Consulta[] {
  return [...consultas].sort((a, b) => a.ordem - b.ordem);
}

export function getConsulta(id: number): Consulta | undefined {
  return consultas.find((c) => c.id === id);
}

export function getHistorico(consultaId: number): HistoricoItem[] {
  return historico
    .filter((h) => h.consultaId === consultaId)
    .sort((a, b) => b.data.localeCompare(a.data));
}

export function getUsuarios(): Usuario[] {
  return [...usuarios];
}

export function getSolicitacoes(): SolicitacaoAcesso[] {
  return [...solicitacoes];
}

export function getStats() {
  const porStatus: Record<string, number> = {};
  const porOrigem: Record<string, number> = {};
  for (const c of consultas) {
    porStatus[c.status] = (porStatus[c.status] || 0) + 1;
    porOrigem[c.origem] = (porOrigem[c.origem] || 0) + 1;
  }
  return {
    total: consultas.length,
    porStatus,
    porOrigem,
    concluidas: porStatus["Concluída"] || 0,
    novas: porStatus["Nova"] || 0,
    emExecucao: porStatus["Em execução"] || 0,
    progressoMedio:
      consultas.length === 0
        ? 0
        : Math.round(consultas.reduce((s, c) => s + c.progresso, 0) / consultas.length),
  };
}

export async function registrarHistorico(
  consultaId: number,
  autor: string,
  acao: string,
  detalhe: string,
) {
  const item: HistoricoItem = {
    id: proximoHistoricoId++,
    consultaId,
    data: new Date().toISOString(),
    autor,
    acao,
    detalhe,
  };
  historico.push(item);
  const pool = getPool();
  if (pool) {
    try {
      await pool.query(
        "INSERT INTO historico (consulta_id, data, autor, acao, detalhe) VALUES ($1,$2,$3,$4,$5)",
        [consultaId, item.data, autor, acao, detalhe],
      );
    } catch (err) {
      console.error("[store] falha ao persistir histórico:", (err as Error).message);
    }
  }
  return item;
}

export async function atualizarConsulta(
  id: number,
  patch: Partial<Consulta>,
): Promise<Consulta | null> {
  const c = consultas.find((x) => x.id === id);
  if (!c) return null;
  Object.assign(c, patch);
  const pool = getPool();
  if (pool) {
    try {
      await pool.query(
        `UPDATE consultas SET titulo=$1, descricao=$2, cliente=$3, projeto=$4,
         origem=$5, tipo_atividade=$6, status=$7, prioridade=$8, progresso=$9,
         responsavel=$10, data_criacao=$11, previsao=$12, ordem=$13 WHERE id=$14`,
        [
          c.titulo, c.descricao, c.cliente, c.projeto, c.origem,
          c.tipoAtividade, c.status, c.prioridade, c.progresso,
          c.responsavel, c.dataCriacao, c.previsao, c.ordem, c.id,
        ],
      );
    } catch (err) {
      console.error("[store] falha ao persistir consulta:", (err as Error).message);
    }
  }
  return c;
}

export async function reordenar(ids: number[]): Promise<void> {
  const porId = new Map(consultas.map((c) => [c.id, c]));
  ids.forEach((id, i) => {
    const c = porId.get(id);
    if (c) c.ordem = i + 1;
  });
  // Consultas fora da lista vão para o fim, mantendo a ordem relativa.
  let prox = ids.length + 1;
  for (const c of consultas) {
    if (!ids.includes(c.id)) c.ordem = prox++;
  }
  consultas.sort((a, b) => a.ordem - b.ordem);
  const pool = getPool();
  if (pool) {
    try {
      for (const c of consultas) {
        await pool.query("UPDATE consultas SET ordem=$1 WHERE id=$2", [c.ordem, c.id]);
      }
    } catch (err) {
      console.error("[store] falha ao persistir ordem:", (err as Error).message);
    }
  }
}

export async function atualizarUsuario(
  username: string,
  patch: Partial<Pick<Usuario, "nivel" | "ativo">>,
): Promise<Usuario | null> {
  const u = usuarios.find((x) => x.username === username);
  if (!u) return null;
  if (patch.nivel) u.nivel = patch.nivel as NivelAcesso;
  if (typeof patch.ativo === "boolean") u.ativo = patch.ativo;
  const pool = getPool();
  if (pool) {
    try {
      await pool.query("UPDATE usuarios SET nivel=$1, ativo=$2 WHERE username=$3", [
        u.nivel,
        u.ativo,
        username,
      ]);
    } catch (err) {
      console.error("[store] falha ao persistir usuário:", (err as Error).message);
    }
  }
  return u;
}

export function registrarSolicitacao(dados: Omit<SolicitacaoAcesso, "id" | "data">) {
  const item: SolicitacaoAcesso = {
    ...dados,
    id: proximaSolicitacaoId++,
    data: new Date().toISOString(),
  };
  solicitacoes.push(item);
  return item;
}
