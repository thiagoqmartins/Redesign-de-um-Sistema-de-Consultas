import { cookies } from "next/headers";
import { COOKIE_NAME, lerSessao } from "@/lib/auth";
import type { Sessao } from "@/lib/types";

export function getSessao(): Sessao | null {
  return lerSessao(cookies().get(COOKIE_NAME)?.value);
}

export function exigirSessao(): Sessao | null {
  return getSessao();
}
