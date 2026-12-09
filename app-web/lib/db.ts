import { Pool } from "pg";

/**
 * Pool do Postgres (Vercel Postgres / Neon) via DATABASE_URL.
 * Sem DATABASE_URL o app usa os dados do seed em memória (lib/store.ts).
 */
let pool: Pool | null = null;

export function getPool(): Pool | null {
  if (!process.env.DATABASE_URL) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 5,
    });
    pool.on("error", (err) => console.error("[db] erro no pool:", err.message));
  }
  return pool;
}

export function usaBanco(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS consultas (
  id INTEGER PRIMARY KEY,
  numero TEXT NOT NULL UNIQUE,
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  cliente TEXT NOT NULL,
  projeto TEXT NOT NULL,
  origem TEXT NOT NULL,
  tipo_atividade TEXT NOT NULL,
  status TEXT NOT NULL,
  prioridade TEXT NOT NULL,
  progresso INTEGER NOT NULL DEFAULT 0,
  responsavel TEXT NOT NULL,
  data_criacao DATE NOT NULL,
  previsao DATE NOT NULL,
  ordem INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS usuarios (
  username TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  nivel TEXT NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em DATE NOT NULL
);
CREATE TABLE IF NOT EXISTS historico (
  id SERIAL PRIMARY KEY,
  consulta_id INTEGER NOT NULL REFERENCES consultas(id) ON DELETE CASCADE,
  data TIMESTAMPTZ NOT NULL,
  autor TEXT NOT NULL,
  acao TEXT NOT NULL,
  detalhe TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_historico_consulta ON historico(consulta_id);
CREATE INDEX IF NOT EXISTS idx_consultas_status ON consultas(status);
CREATE INDEX IF NOT EXISTS idx_consultas_ordem ON consultas(ordem);
`;
