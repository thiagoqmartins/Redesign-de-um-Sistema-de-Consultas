import type { TipoAtividade } from "./types";

/** Regras simples de triagem por palavras-chave (simulação da classificacao.py). */
const REGRAS: Array<{
  palavras: string[];
  tipo: TipoAtividade;
  prioridade: "Alta" | "Média" | "Baixa";
}> = [
  {
    palavras: ["turbina", "vapor", "cogeração", "biomassa", "condensação", "contrapressão", "rotor", "palheta"],
    tipo: "Dimensionamento de turbina",
    prioridade: "Alta",
  },
  {
    palavras: ["redutor", "planetário", "helicoidal", "rosca sem-fim", "ortogonal", "coaxial", "torque"],
    tipo: "Seleção de redutor",
    prioridade: "Média",
  },
  {
    palavras: ["vibração", "desempenho", "consumo específico", "eficiência", "análise"],
    tipo: "Análise de desempenho",
    prioridade: "Média",
  },
  {
    palavras: ["orçamento", "preço", "proposta", "custo"],
    tipo: "Orçamento técnico",
    prioridade: "Baixa",
  },
  {
    palavras: ["retrofit", "modernização", "troca de", "atualização"],
    tipo: "Viabilidade de retrofit",
    prioridade: "Média",
  },
  {
    palavras: ["vazamento", "defeito", "falha", "suporte", "pós-venda", "garantia", "manutenção"],
    tipo: "Suporte pós-venda",
    prioridade: "Alta",
  },
  {
    palavras: ["estudo", "aplicação", "viabilidade"],
    tipo: "Estudo de aplicação",
    prioridade: "Baixa",
  },
];

export interface Classificacao {
  tipo: TipoAtividade;
  prioridade: "Alta" | "Média" | "Baixa";
  regra: string;
}

export function classificarAutomaticamente(titulo: string, descricao: string): Classificacao {
  const texto = `${titulo} ${descricao}`.toLowerCase();
  for (const regra of REGRAS) {
    const achada = regra.palavras.find((p) => texto.includes(p));
    if (achada) {
      return { tipo: regra.tipo, prioridade: regra.prioridade, regra: `palavra-chave "${achada}"` };
    }
  }
  return {
    tipo: "Estudo de aplicação",
    prioridade: "Baixa",
    regra: "nenhuma palavra-chave — classificação padrão",
  };
}
