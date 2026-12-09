import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Nome do cookie de sessão (mesmo valor de COOKIE_NAME em lib/auth.ts).
// Não importar lib/auth aqui: o middleware roda no Edge Runtime e o bcryptjs
// usa APIs Node (setImmediate/nextTick) não suportadas nele.
const COOKIE_NAME = "gct_session";

export function middleware(req: NextRequest) {
  const sessao = req.cookies.get(COOKIE_NAME)?.value;
  const { pathname } = req.nextUrl;

  if (pathname === "/login" && sessao) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  if (pathname === "/" && !sessao) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login"],
};
