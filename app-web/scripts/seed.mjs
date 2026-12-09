#!/usr/bin/env node
/**
 * Seed do Postgres para o Gestão de Consultas Técnicas.
 *
 * Uso:
 *   DATABASE_URL=postgres://... node scripts/seed.mjs
 *
 * Cria as tabelas (consultas, usuarios, historico), limpa o conteúdo anterior
 * e insere o seed determinístico (128 consultas fictícias, 5 usuários, histórico).
 * Idempotente: pode rodar quantas vezes quiser — sempre deixa o banco no
 * estado do seed.
 *
 * Os dados fictícios são gerados pelo mesmo gerador usado pelo app em memória
 * (lib/seed.ts), duplicado aqui em JS puro para não depender de build TS.
 */

import pg from "pg";

const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error("Erro: defina DATABASE_URL (ex.: DATABASE_URL=postgres://... node scripts/seed.mjs)");
  process.exit(1);
}

// ---- Gerador determinístico (mesmo algoritmo de lib/seed.ts) ----
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLIENTES = [
  "Indústria Metalúrgica Atlas", "Usina Santa Clara", "Papelaria Industrial Horizonte",
  "Cimento Vale do Rio", "Açúcar e Álcool Boa Vista", "Frigorífico Serra Azul",
  "Mineração Pedra Forte", "Têxtil Fio Dourado", "Química Litoral Sul",
  "Siderúrgica Porto Novo", "Cervejaria Três Torres", "Cooperativa Agrícola Primavera",
  "Energia Renovável Alto Sertão", "Plásticos Monte Verde", "Alimentos Sabor do Campo",
  "Papel e Celulose Rio Branco",
];
const PROJETOS = [
  "Turbina a vapor 12 MW — cogeração", "Redutor planetário linha de moagem",
  "Turbina de contrapressão 4,5 MW", "Redutor helicoidal transportador",
  "Modernização turbina 8 MW", "Redutor de rosca sem-fim extrusora",
  "Turbina de condensação 25 MW", "Acionamento redutor forno rotativo",
  "Turbina a vapor 2 MW — biomassa", "Redutor coaxial bomba de processo",
  "Retrofit turbina 15 MW", "Redutor ortogonal misturador industrial",
];
const RESPONSAVEIS = [
  "Ana Beatriz Souza", "Carlos Eduardo Lima", "Mariana Ferreira", "João Pedro Almeida",
  "Fernanda Rocha", "Rafael Monteiro", "Camila Duarte", "Bruno Carvalho",
  "Patrícia Gomes", "Diego Santos", "Larissa Mendes", "Gustavo Ribeiro",
];
const TITULOS = [
  ["Dimensionamento de turbina a vapor para cogeração", "Cliente solicita dimensionamento de turbina a vapor para planta de cogeração com bagaço de cana. Vapor de entrada 42 bar / 420 °C, contrapressão 3,5 bar.", "Dimensionamento de turbina"],
  ["Seleção de redutor para transportador de correia", "Seleção de redutor helicoidal para transportador de correia de 800 m com carga de 1.200 t/h.", "Seleção de redutor"],
  ["Análise de vibração em turbina de 15 MW", "Análise de desempenho e vibração em turbina em operação há 12 anos. Níveis elevados em 2x a rotação.", "Análise de desempenho"],
  ["Orçamento técnico de turbina de condensação", "Elaboração de orçamento técnico-comercial para turbina de condensação de 25 MW.", "Orçamento técnico"],
  ["Viabilidade de retrofit em turbina antiga", "Estudo de viabilidade de retrofit com troca de palhetas e modernização do sistema de controle.", "Viabilidade de retrofit"],
  ["Suporte pós-venda — vazamento em selo de redutor", "Cliente relata vazamento recorrente no selo do eixo de saída do redutor da linha de moagem.", "Suporte pós-venda"],
  ["Estudo de aplicação de redutor planetário", "Estudo de aplicação de redutor planetário para acionamento de moinho com picos de torque.", "Estudo de aplicação"],
  ["Dimensionamento de turbina para biomassa", "Dimensionamento de turbina a vapor de 2 MW para queima de biomassa residual.", "Dimensionamento de turbina"],
  ["Redutor para forno rotativo — verificação térmica", "Verificação da capacidade térmica do redutor do forno rotativo em operação contínua.", "Seleção de redutor"],
  ["Análise de consumo específico de turbina", "Análise de desempenho comparando consumo específico real com curva de projeto.", "Análise de desempenho"],
  ["Orçamento de redutor ortogonal para misturador", "Orçamento técnico de redutor ortogonal para misturador industrial com agitador de 30 kW.", "Orçamento técnico"],
  ["Retrofit de controle eletrônico em turbina", "Estudo de retrofit do sistema de controle mecânico-hidráulico para controle eletrônico.", "Viabilidade de retrofit"],
];
const ORIGENS = ["Engenharia", "Orçamentos", "Vendas", "Gestão de Projetos"];
const STATUS = ["Nova", "Em triagem", "Em execução", "Aguardando SAP", "Concluída", "Devolvida"];

const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (base, n) => { const d = new Date(base); d.setDate(d.getDate() + n); return d; };

function gerarConsultas(total = 128) {
  const rnd = mulberry32(20261209);
  const inicio = new Date("2025-09-01T00:00:00Z");
  const fim = new Date("2026-12-09T00:00:00Z");
  const spanDias = Math.floor((fim - inicio) / 86400000);
  const lista = [];
  for (let i = 0; i < total; i++) {
    const [titulo, descricao, tipo] = TITULOS[Math.floor(rnd() * TITULOS.length)];
    const cliente = CLIENTES[Math.floor(rnd() * CLIENTES.length)];
    const status = STATUS[Math.floor(rnd() * STATUS.length)];
    const prioridade = rnd() < 0.3 ? "Alta" : rnd() < 0.6 ? "Média" : "Baixa";
    const criado = addDays(inicio, Math.floor(rnd() * spanDias));
    const progresso =
      status === "Concluída" ? 100
      : status === "Nova" ? 0
      : status === "Em triagem" ? 5 + Math.floor(rnd() * 10)
      : status === "Devolvida" ? 10 + Math.floor(rnd() * 20)
      : 20 + Math.floor(rnd() * 75);
    lista.push({
      id: i + 1,
      numero: `CT-${String(1000 + i).padStart(4, "0")}`,
      titulo: `${titulo} — ${cliente.split(" ").slice(-1)[0]}`,
      descricao,
      cliente,
      projeto: PROJETOS[Math.floor(rnd() * PROJETOS.length)],
      origem: ORIGENS[Math.floor(rnd() * ORIGENS.length)],
      tipoAtividade: tipo,
      status,
      prioridade,
      progresso,
      responsavel: RESPONSAVEIS[Math.floor(rnd() * RESPONSAVEIS.length)],
      dataCriacao: iso(criado),
      previsao: iso(addDays(criado, 15 + Math.floor(rnd() * 75))),
      ordem: i + 1,
    });
  }
  for (let i = 0; i < 12; i++) {
    lista[i].status = "Nova";
    lista[i].progresso = 0;
    lista[i].tipoAtividade = "Não classificado";
  }
  return lista;
}

const USUARIOS = [
  ["admin", "Administrador Demo", "admin@consultas.demo", "administrador", true],
  ["moderador", "Moderador Demo", "moderador@consultas.demo", "moderador", true],
  ["visualizador", "Visualizador Demo", "visualizador@consultas.demo", "visualizador", true],
  ["ana.souza", "Ana Beatriz Souza", "ana.souza@consultas.demo", "moderador", true],
  ["carlos.lima", "Carlos Eduardo Lima", "carlos.lima@consultas.demo", "visualizador", false],
];

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS consultas (
  id INTEGER PRIMARY KEY, numero TEXT NOT NULL UNIQUE, titulo TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '', cliente TEXT NOT NULL, projeto TEXT NOT NULL,
  origem TEXT NOT NULL, tipo_atividade TEXT NOT NULL, status TEXT NOT NULL,
  prioridade TEXT NOT NULL, progresso INTEGER NOT NULL DEFAULT 0, responsavel TEXT NOT NULL,
  data_criacao DATE NOT NULL, previsao DATE NOT NULL, ordem INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS usuarios (
  username TEXT PRIMARY KEY, nome TEXT NOT NULL, email TEXT NOT NULL,
  nivel TEXT NOT NULL, ativo BOOLEAN NOT NULL DEFAULT TRUE, criado_em DATE NOT NULL
);
CREATE TABLE IF NOT EXISTS historico (
  id SERIAL PRIMARY KEY, consulta_id INTEGER NOT NULL REFERENCES consultas(id) ON DELETE CASCADE,
  data TIMESTAMPTZ NOT NULL, autor TEXT NOT NULL, acao TEXT NOT NULL, detalhe TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_historico_consulta ON historico(consulta_id);
CREATE INDEX IF NOT EXISTS idx_consultas_status ON consultas(status);
CREATE INDEX IF NOT EXISTS idx_consultas_ordem ON consultas(ordem);
`;

async function main() {
  const pool = new pg.Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5 });
  const consultas = gerarConsultas();
  try {
    await pool.query(SCHEMA_SQL);
    await pool.query("TRUNCATE historico, consultas, usuarios RESTART IDENTITY CASCADE");
    for (const c of consultas) {
      await pool.query(
        `INSERT INTO consultas (id, numero, titulo, descricao, cliente, projeto, origem,
         tipo_atividade, status, prioridade, progresso, responsavel, data_criacao, previsao, ordem)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [c.id, c.numero, c.titulo, c.descricao, c.cliente, c.projeto, c.origem,
         c.tipoAtividade, c.status, c.prioridade, c.progresso, c.responsavel,
         c.dataCriacao, c.previsao, c.ordem],
      );
    }
    for (const [username, nome, email, nivel, ativo] of USUARIOS) {
      await pool.query(
        "INSERT INTO usuarios (username, nome, email, nivel, ativo, criado_em) VALUES ($1,$2,$3,$4,$5,$6)",
        [username, nome, email, nivel, ativo, "2026-12-09"],
      );
    }
    let nHist = 0;
    for (const c of consultas) {
      const n = c.status === "Nova" ? 1 : 2 + (c.id % 3);
      for (let k = 0; k < n; k++) {
        await pool.query(
          "INSERT INTO historico (consulta_id, data, autor, acao, detalhe) VALUES ($1,$2,$3,$4,$5)",
          [c.id, new Date(`${c.dataCriacao}T${String(8 + k * 2).padStart(2, "0")}:00:00Z`).toISOString(),
           k === 0 ? "Equipe comercial" : c.responsavel, "Registro", "Evento inicial do histórico da consulta."],
        );
        nHist++;
      }
    }
    console.log(`Seed aplicado: ${consultas.length} consultas, ${USUARIOS.length} usuários, ${nHist} eventos de histórico.`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Falha no seed:", err.message);
  process.exit(1);
});
