import Image from "next/image";
import type { Sessao } from "@/lib/types";
import { NIVEIS_LABEL } from "@/lib/types";

export default function Header({
  usuario,
  onSair,
}: {
  usuario: Sessao;
  onSair: () => void;
}) {
  return (
    <header className="bg-brand-900 text-white shadow">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Image
          src="/logo.svg"
          alt="Logo Gestão de Consultas Técnicas"
          width={44}
          height={44}
          className="rounded-full bg-white p-0.5"
        />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold leading-tight">
            Gestão de Consultas Técnicas
          </h1>
          <p className="text-xs text-brand-200">
            Turbinas a vapor · Redutores industriais · Engenharia de aplicação
          </p>
        </div>
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold">{usuario.nome}</p>
          <p className="text-xs text-brand-200">
            {NIVEIS_LABEL[usuario.nivel]} · @{usuario.username}
          </p>
        </div>
        <button
          onClick={onSair}
          className="rounded-md bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20"
        >
          Sair
        </button>
      </div>
    </header>
  );
}
