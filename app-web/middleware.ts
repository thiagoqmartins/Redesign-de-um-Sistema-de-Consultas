import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Nome do cookie de sessão (mesmo valor de COOKIE_NAME em lib/auth.ts).
// Não importar lib/auth aqui: o middleware roda no Edge Runtime e o bcryptjs
// usa APIs Node (setImmediate/nextTick) não suportadas nele. Por isso a
// validação HMAC do cookie é reimplementada abaixo com WebCrypto
// (crypto.subtle) — a mesma assinatura que lib/auth.ts gera:
// base64url(payload).HMAC-SHA256(payload, SESSION_SECRET).
// O token já é stateless (não depende de nada guardado em memória do
// servidor), então validar aqui basta para a sessão valer em qualquer
// instância serverless.
const COOKIE_NAME = "gct_session";
const SECRET = process.env.SESSION_SECRET || "gct-dev-secret-trocar-em-producao";

function base64urlDecode(input: string): Uint8Array {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function base64urlEncode(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Valida a assinatura HMAC e a expiração do cookie de sessão. */
async function sessaoValida(valor: string | undefined): Promise<boolean> {
  if (!valor) return false;
  const [payload, assinatura] = valor.split(".");
  if (!payload || !assinatura) return false;
  try {
    const dados = JSON.parse(new TextDecoder().decode(base64urlDecode(payload))) as {
      exp?: number;
    };
    if (!dados.exp || Date.now() > dados.exp) return false;
    const chave = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const mac = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(payload));
    return base64urlEncode(new Uint8Array(mac)) === assinatura;
  } catch {
    return false;
  }
}

function limparCookie(res: NextResponse): NextResponse {
  res.cookies.set(COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return res;
}

export async function middleware(req: NextRequest) {
  const cookie = req.cookies.get(COOKIE_NAME)?.value;
  const { pathname } = req.nextUrl;

  if (pathname === "/login") {
    if (!cookie) return NextResponse.next();
    if (await sessaoValida(cookie)) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    // Cookie inválido ou expirado: fica na tela de login e descarta o
    // cookie, senão o usuário ficaria preso no ciclo /login -> / -> /login.
    return limparCookie(NextResponse.next());
  }
  if (pathname === "/") {
    if (cookie && (await sessaoValida(cookie))) return NextResponse.next();
    const res = NextResponse.redirect(new URL("/login", req.url));
    if (cookie) limparCookie(res);
    return res;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login"],
};
