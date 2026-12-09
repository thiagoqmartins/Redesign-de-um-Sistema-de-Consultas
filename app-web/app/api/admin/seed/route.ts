import { NextResponse } from "next/server";
import { getSessao } from "@/lib/api-auth";
import { podeAdministrar } from "@/lib/auth";
import { getPool, SCHEMA_SQL, usaBanco } from "@/lib/db";
import { gerarConsultas, gerarHistorico, gerarUsuarios } from "@/lib/seed";
import { ensureLoaded, getConsultas, resetSeed } from "@/lib/store";

/**
 * POST /api/admin/seed — só administrador.
 * Com DATABASE_URL: cria as tabelas e reinsere o seed no Postgres.
 * Sem DATABASE_URL: reinicializa os dados em memória e retorna a contagem.
 */
export async function POST() {
  const sessao = getSessao();
  if (!sessao) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  if (!podeAdministrar(sessao.nivel)) {
    return NextResponse.json({ erro: "Acesso restrito ao administrador." }, { status: 403 });
  }
  await ensureLoaded();

  if (!usaBanco()) {
    resetSeed();
    return NextResponse.json({
      ok: true,
      modo: "memoria",
      consultas: getConsultas().length,
      mensagem: "Seed em memória reinicializado (sem DATABASE_URL).",
    });
  }

  const pool = getPool()!;
  const consultas = gerarConsultas();
  const historico = gerarHistorico(consultas);
  const usuarios = gerarUsuarios();
  try {
    await pool.query(SCHEMA_SQL);
    await pool.query("TRUNCATE historico, consultas, usuarios RESTART IDENTITY CASCADE");
    for (const c of consultas) {
      await pool.query(
        `INSERT INTO consultas (id, numero, titulo, descricao, cliente, projeto, origem,
         tipo_atividade, status, prioridade, progresso, responsavel, data_criacao, previsao, ordem)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [
          c.id, c.numero, c.titulo, c.descricao, c.cliente, c.projeto, c.origem,
          c.tipoAtividade, c.status, c.prioridade, c.progresso, c.responsavel,
          c.dataCriacao, c.previsao, c.ordem,
        ],
      );
    }
    for (const u of usuarios) {
      await pool.query(
        "INSERT INTO usuarios (username, nome, email, nivel, ativo, criado_em) VALUES ($1,$2,$3,$4,$5,$6)",
        [u.username, u.nome, u.email, u.nivel, u.ativo, u.criadoEm],
      );
    }
    for (const h of historico) {
      await pool.query(
        "INSERT INTO historico (consulta_id, data, autor, acao, detalhe) VALUES ($1,$2,$3,$4,$5)",
        [h.consultaId, h.data, h.autor, h.acao, h.detalhe],
      );
    }
    resetSeed();
    return NextResponse.json({
      ok: true,
      modo: "postgres",
      consultas: consultas.length,
      usuarios: usuarios.length,
      historico: historico.length,
      mensagem: "Seed aplicado no Postgres.",
    });
  } catch (err) {
    return NextResponse.json(
      { erro: `Falha no seed: ${(err as Error).message}` },
      { status: 500 },
    );
  }
}
