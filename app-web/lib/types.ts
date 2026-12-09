export type NivelAcesso = "administrador" | "moderador" | "visualizador";

export type Origem = "Engenharia" | "Orçamentos" | "Vendas" | "Gestão de Projetos";
export type StatusConsulta =
  | "Nova"
  | "Em triagem"
  | "Em execução"
  | "Aguardando SAP"
  | "Concluída"
  | "Devolvida";
export type Prioridade = "Alta" | "Média" | "Baixa";
export type TipoAtividade =
  | "Dimensionamento de turbina"
  | "Seleção de redutor"
  | "Análise de desempenho"
  | "Orçamento técnico"
  | "Viabilidade de retrofit"
  | "Suporte pós-venda"
  | "Estudo de aplicação"
  | "Não classificado";

export interface Consulta {
  id: number;
  numero: string;
  titulo: string;
  descricao: string;
  cliente: string;
  projeto: string;
  origem: Origem;
  tipoAtividade: TipoAtividade;
  status: StatusConsulta;
  prioridade: Prioridade;
  progresso: number;
  responsavel: string;
  dataCriacao: string; // ISO yyyy-mm-dd
  previsao: string; // ISO yyyy-mm-dd
  ordem: number;
}

export interface HistoricoItem {
  id: number;
  consultaId: number;
  data: string; // ISO datetime
  autor: string;
  acao: string;
  detalhe: string;
}

export interface Usuario {
  username: string;
  nome: string;
  email: string;
  nivel: NivelAcesso;
  ativo: boolean;
  criadoEm: string;
}

export interface Sessao {
  username: string;
  nome: string;
  nivel: NivelAcesso;
}

export interface SolicitacaoAcesso {
  id: number;
  nome: string;
  email: string;
  usuarioDesejado: string;
  justificativa: string;
  data: string;
}

export const NIVEIS_LABEL: Record<NivelAcesso, string> = {
  administrador: "Administrador",
  moderador: "Moderador",
  visualizador: "Visualizador",
};

export const STATUS_LIST: StatusConsulta[] = [
  "Nova",
  "Em triagem",
  "Em execução",
  "Aguardando SAP",
  "Concluída",
  "Devolvida",
];

export const ORIGENS: Origem[] = [
  "Engenharia",
  "Orçamentos",
  "Vendas",
  "Gestão de Projetos",
];

export const TIPOS_ATIVIDADE: TipoAtividade[] = [
  "Dimensionamento de turbina",
  "Seleção de redutor",
  "Análise de desempenho",
  "Orçamento técnico",
  "Viabilidade de retrofit",
  "Suporte pós-venda",
  "Estudo de aplicação",
  "Não classificado",
];
