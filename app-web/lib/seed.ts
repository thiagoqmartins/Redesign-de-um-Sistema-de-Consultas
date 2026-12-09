import type {
  Consulta,
  HistoricoItem,
  Origem,
  Prioridade,
  StatusConsulta,
  TipoAtividade,
  Usuario,
} from "./types";

/** PRNG determinístico (mulberry32) — o seed é sempre o mesmo. */
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLIENTES = [
  "Indústria Metalúrgica Atlas",
  "Usina Santa Clara",
  "Papelaria Industrial Horizonte",
  "Cimento Vale do Rio",
  "Açúcar e Álcool Boa Vista",
  "Frigorífico Serra Azul",
  "Mineração Pedra Forte",
  "Têxtil Fio Dourado",
  "Química Litoral Sul",
  "Siderúrgica Porto Novo",
  "Cervejaria Três Torres",
  "Cooperativa Agrícola Primavera",
  "Energia Renovável Alto Sertão",
  "Plásticos Monte Verde",
  "Alimentos Sabor do Campo",
  "Papel e Celulose Rio Branco",
];

const PROJETOS = [
  "Turbina a vapor 12 MW — cogeração",
  "Redutor planetário linha de moagem",
  "Turbina de contrapressão 4,5 MW",
  "Redutor helicoidal transportador",
  "Modernização turbina 8 MW",
  "Redutor de rosca sem-fim extrusora",
  "Turbina de condensação 25 MW",
  "Acionamento redutor forno rotativo",
  "Turbina a vapor 2 MW — biomassa",
  "Redutor coaxial bomba de processo",
  "Retrofit turbina 15 MW",
  "Redutor ortogonal misturador industrial",
];

const RESPONSAVEIS = [
  "Ana Beatriz Souza",
  "Carlos Eduardo Lima",
  "Mariana Ferreira",
  "João Pedro Almeida",
  "Fernanda Rocha",
  "Rafael Monteiro",
  "Camila Duarte",
  "Bruno Carvalho",
  "Patrícia Gomes",
  "Diego Santos",
  "Larissa Mendes",
  "Gustavo Ribeiro",
];

const TITULOS: Array<{ titulo: string; descricao: string; tipo: TipoAtividade }> = [
  {
    titulo: "Dimensionamento de turbina a vapor para cogeração",
    descricao:
      "Cliente solicita dimensionamento de turbina a vapor para planta de cogeração com bagaço de cana. Vapor de entrada 42 bar / 420 °C, contrapressão 3,5 bar. Avaliar potência, consumo específico e curva de desempenho em carga parcial.",
    tipo: "Dimensionamento de turbina",
  },
  {
    titulo: "Seleção de redutor para transportador de correia",
    descricao:
      "Seleção de redutor helicoidal para transportador de correia de 800 m com carga de 1.200 t/h. Verificar torque de partida, fator de serviço e vida útil dos rolamentos.",
    tipo: "Seleção de redutor",
  },
  {
    titulo: "Análise de vibração em turbina de 15 MW",
    descricao:
      "Análise de desempenho e vibração em turbina em operação há 12 anos. Níveis elevados em 2x a rotação. Solicitar levantamento de folgas e avaliação de balanceamento do rotor.",
    tipo: "Análise de desempenho",
  },
  {
    titulo: "Orçamento técnico de turbina de condensação",
    descricao:
      "Elaboração de orçamento técnico-comercial para turbina de condensação de 25 MW, incluindo condensador, sistema de vácuo e lista de sobressalentes recomendados.",
    tipo: "Orçamento técnico",
  },
  {
    titulo: "Viabilidade de retrofit em turbina antiga",
    descricao:
      "Estudo de viabilidade de retrofit com troca de palhetas e modernização do sistema de controle em turbina de 1978. Comparar ganho de eficiência e payback estimado.",
    tipo: "Viabilidade de retrofit",
  },
  {
    titulo: "Suporte pós-venda — vazamento em selo de redutor",
    descricao:
      "Cliente relata vazamento recorrente no selo do eixo de saída do redutor da linha de moagem. Orientar inspeção, peça de reposição e procedimento de troca em campo.",
    tipo: "Suporte pós-venda",
  },
  {
    titulo: "Estudo de aplicação de redutor planetário",
    descricao:
      "Estudo de aplicação de redutor planetário para acionamento de moinho com picos de torque. Avaliar configuração de estágios e refrigeração do óleo.",
    tipo: "Estudo de aplicação",
  },
  {
    titulo: "Dimensionamento de turbina para biomassa",
    descricao:
      "Dimensionamento de turbina a vapor de 2 MW para queima de biomassa residual. Vapor saturado 21 bar. Definir configuração de estágios e materiais.",
    tipo: "Dimensionamento de turbina",
  },
  {
    titulo: "Redutor para forno rotativo — verificação térmica",
    descricao:
      "Verificação da capacidade térmica do redutor do forno rotativo em operação contínua. Avaliar necessidade de trocador de calor externo para o óleo.",
    tipo: "Seleção de redutor",
  },
  {
    titulo: "Análise de consumo específico de turbina",
    descricao:
      "Análise de desempenho comparando consumo específico real com curva de projeto. Desvio de 6% identificado pela operação; investigar causas.",
    tipo: "Análise de desempenho",
  },
  {
    titulo: "Orçamento de redutor ortogonal para misturador",
    descricao:
      "Orçamento técnico de redutor ortogonal para misturador industrial com agitador de 30 kW. Incluir motor, acoplamento e base de fixação.",
    tipo: "Orçamento técnico",
  },
  {
    titulo: "Retrofit de controle eletrônico em turbina",
    descricao:
      "Estudo de retrofit do sistema de controle mecânico-hidráulico para controle eletrônico com válvula de admissão proporcional e proteção contra sobrevelocidade.",
    tipo: "Viabilidade de retrofit",
  },
];

const ORIGENS: Origem[] = ["Engenharia", "Orçamentos", "Vendas", "Gestão de Projetos"];
const STATUS: StatusConsulta[] = [
  "Nova",
  "Em triagem",
  "Em execução",
  "Aguardando SAP",
  "Concluída",
  "Devolvida",
];

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(base: Date, n: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}

/** Gera as consultas fictícias do seed (determinístico). */
export function gerarConsultas(total = 128): Consulta[] {
  const rnd = mulberry32(20261209);
  const inicio = new Date("2025-09-01T00:00:00Z");
  const fim = new Date("2026-12-09T00:00:00Z");
  const spanDias = Math.floor((fim.getTime() - inicio.getTime()) / 86400000);
  const lista: Consulta[] = [];

  for (let i = 0; i < total; i++) {
    const t = TITULOS[Math.floor(rnd() * TITULOS.length)];
    const cliente = CLIENTES[Math.floor(rnd() * CLIENTES.length)];
    const projeto = PROJETOS[Math.floor(rnd() * PROJETOS.length)];
    const origem = ORIGENS[Math.floor(rnd() * ORIGENS.length)];
    const status = STATUS[Math.floor(rnd() * STATUS.length)];
    const prioridade: Prioridade =
      rnd() < 0.3 ? "Alta" : rnd() < 0.6 ? "Média" : "Baixa";
    const criado = addDays(inicio, Math.floor(rnd() * spanDias));
    const previsao = addDays(criado, 15 + Math.floor(rnd() * 75));
    const progresso =
      status === "Concluída"
        ? 100
        : status === "Nova"
          ? 0
          : status === "Em triagem"
            ? 5 + Math.floor(rnd() * 10)
            : status === "Devolvida"
              ? 10 + Math.floor(rnd() * 20)
              : 20 + Math.floor(rnd() * 75);
    const numero = `CT-${String(1000 + i).padStart(4, "0")}`;

    lista.push({
      id: i + 1,
      numero,
      titulo: `${t.titulo} — ${cliente.split(" ").slice(-1)[0]}`,
      descricao: t.descricao,
      cliente,
      projeto,
      origem,
      tipoAtividade: t.tipo,
      status,
      prioridade,
      progresso,
      responsavel: RESPONSAVEIS[Math.floor(rnd() * RESPONSAVEIS.length)],
      dataCriacao: iso(criado),
      previsao: iso(previsao),
      ordem: i + 1,
    });
  }

  // Garante pelo menos algumas consultas "Novas" para a Triagem.
  for (let i = 0; i < 12; i++) {
    lista[i].status = "Nova";
    lista[i].progresso = 0;
    lista[i].tipoAtividade = "Não classificado";
  }
  return lista;
}

/** Histórico inicial simulado para algumas consultas. */
export function gerarHistorico(consultas: Consulta[]): HistoricoItem[] {
  const itens: HistoricoItem[] = [];
  let id = 1;
  const acoes: Array<[string, string]> = [
    ["Criação", "Consulta registrada no sistema pela equipe comercial."],
    ["Triagem", "Consulta encaminhada para a engenharia de aplicação."],
    ["Análise", "Engenharia iniciou a análise técnica da solicitação."],
    ["SAP", "Consulta sincronizada com o SAP (simulação)."],
    ["Atualização", "Progresso atualizado pelo responsável."],
  ];
  for (const c of consultas) {
    const n = c.status === "Nova" ? 1 : 2 + (c.id % 3);
    for (let k = 0; k < n; k++) {
      const [acao, detalhe] = acoes[(c.id + k) % acoes.length];
      itens.push({
        id: id++,
        consultaId: c.id,
        data: new Date(`${c.dataCriacao}T${String(8 + k * 2).padStart(2, "0")}:00:00Z`).toISOString(),
        autor: k === 0 ? "Equipe comercial" : c.responsavel,
        acao,
        detalhe,
      });
    }
  }
  return itens;
}

/** Usuários de demonstração (sem senha aqui — ver lib/auth.ts). */
export function gerarUsuarios(): Usuario[] {
  const hoje = "2026-12-09";
  return [
    {
      username: "admin",
      nome: "Administrador Demo",
      email: "admin@consultas.demo",
      nivel: "administrador",
      ativo: true,
      criadoEm: hoje,
    },
    {
      username: "moderador",
      nome: "Moderador Demo",
      email: "moderador@consultas.demo",
      nivel: "moderador",
      ativo: true,
      criadoEm: hoje,
    },
    {
      username: "visualizador",
      nome: "Visualizador Demo",
      email: "visualizador@consultas.demo",
      nivel: "visualizador",
      ativo: true,
      criadoEm: hoje,
    },
    {
      username: "ana.souza",
      nome: "Ana Beatriz Souza",
      email: "ana.souza@consultas.demo",
      nivel: "moderador",
      ativo: true,
      criadoEm: hoje,
    },
    {
      username: "carlos.lima",
      nome: "Carlos Eduardo Lima",
      email: "carlos.lima@consultas.demo",
      nivel: "visualizador",
      ativo: false,
      criadoEm: hoje,
    },
  ];
}
