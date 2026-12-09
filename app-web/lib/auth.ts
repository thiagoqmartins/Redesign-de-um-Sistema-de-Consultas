import bcrypt from "bcryptjs";
import { createHmac, timingSafeEqual } from "crypto";
import type { NivelAcesso, Sessao } from "./types";

export const COOKIE_NAME = "gct_session";

const SECRET = process.env.SESSION_SECRET || "gct-dev-secret-trocar-em-producao";

/** Contas de demonstração. A senha de todas é "demo123" (hash gerado em runtime). */
export interface ContaDemo {
  username: string;
  nome: string;
  nivel: NivelAcesso;
  hash: string;
}

export const CONTAS_DEMO: ContaDemo[] = (
  [
    { username: "admin", nome: "Administrador Demo", nivel: "administrador", hash: "" },
    { username: "moderador", nome: "Moderador Demo", nivel: "moderador", hash: "" },
    { username: "visualizador", nome: "Visualizador Demo", nivel: "visualizador", hash: "" },
  ] as ContaDemo[]
).map((c) => ({ ...c, hash: bcrypt.hashSync("demo123", 10) }));

export function verificarSenha(username: string, senha: string): Sessao | null {
  const conta = CONTAS_DEMO.find((c) => c.username === username);
  if (!conta) return null;
  if (!bcrypt.compareSync(senha, conta.hash)) return null;
  return { username: conta.username, nome: conta.nome, nivel: conta.nivel };
}

function assinar(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

/** Cria o valor do cookie de sessão: base64url(payload).assinatura.
 * Sessão stateless: o token carrega os dados e a assinatura HMAC com
 * SESSION_SECRET, então vale em qualquer instância do servidor sem
 * precisar de tabela de sessões nem de nada guardado em memória. */
export function criarSessao(sessao: Sessao): string {
  const payload = Buffer.from(
    JSON.stringify({ ...sessao, exp: Date.now() + 12 * 60 * 60 * 1000 }),
  ).toString("base64url");
  return `${payload}.${assinar(payload)}`;
}

/** Valida o cookie e devolve a sessão, ou null se inválido/expirado. */
export function lerSessao(valor: string | undefined | null): Sessao | null {
  if (!valor) return null;
  const [payload, assinatura] = valor.split(".");
  if (!payload || !assinatura) return null;
  const esperado = assinar(payload);
  const a = Buffer.from(assinatura, "utf8");
  const b = Buffer.from(esperado, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const dados = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Sessao & {
      exp: number;
    };
    if (Date.now() > dados.exp) return null;
    return { username: dados.username, nome: dados.nome, nivel: dados.nivel };
  } catch {
    return null;
  }
}

export function podeReordenar(nivel: NivelAcesso): boolean {
  return nivel === "moderador" || nivel === "administrador";
}

export function podeAdministrar(nivel: NivelAcesso): boolean {
  return nivel === "administrador";
}
