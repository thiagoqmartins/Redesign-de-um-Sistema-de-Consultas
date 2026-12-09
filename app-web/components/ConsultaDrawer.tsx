"use client";

import { useEffect, useState } from "react";
import type { Consulta, HistoricoItem, StatusConsulta } from "@/lib/types";
import { STATUS_LIST } from "@/lib/types";

const STATUS_COR: Record<string, string> = {
  Nova: "bg-sky-100 text-sky-800",
  "Em triagem": "bg-amber-100 text-amber-800",
  "Em execução": "bg-indigo-100 text-indigo-800",
  "Aguardando SAP": "bg-violet-100 text-violet-800",
  Concluída: "bg-emerald-100 text-emerald-800",
  Devolvida: "bg-red-100 text-red-700",
};

const PRIORIDADE_COR: Record<string, string> = {
  Alta: "bg-red-100 text-red-700",
  Média: "bg-amber-100 text-amber-800",
  Baixa: "bg-slate-100 text-slate-600",
};

export function formatarData(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COR[status] || "bg-slate-100 text-slate-600"}`}
    >
      {status}
    </span>
  );
}

export function PrioridadeBadge({ prioridade }: { prioridade: string }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${PRIORIDADE_COR[prioridade] || "bg-slate-100 text-slate-600"}`}
    >
      {prioridade}
    </span>
  );
}

export default function ConsultaDrawer({
  consultaId,
  podeEditar,
  onFechar,
  onAtualizado,
}: {
  consultaId: number;
  podeEditar: boolean;
  onFechar: () => void;
  onAtualizado: () => void;
}) {
  const [consulta, setConsulta] = useState<Consulta | null>(null);
  const [historico, setHistorico] = useState<HistoricoItem[]>([]);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [status, setStatus] = useState<StatusConsulta>("Nova");
  const [progresso, setProgresso] = useState(0);

  useEffect(() => {
    fetch(`/api/consultas/${consultaId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.consulta) {
          setConsulta(d.consulta);
          setHistorico(d.historico || []);
          setStatus(d.consulta.status);
          setProgresso(d.consulta.progresso);
        } else {
          setErro(d.erro || "Não foi possível carregar a consulta.");
        }
      })
      .catch(() => setErro("Falha de rede ao carregar a consulta."));
  }, [consultaId]);

  async function salvar() {
    setSalvando(true);
    const res = await fetch(`/api/consultas/${consultaId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, progresso }),
    });
    setSalvando(false);
    if (!res.ok) {
      const d = await res.json();
      setErro(d.erro || "Falha ao salvar.");
      return;
    }
    onAtualizado();
    onFechar();
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/40" onClick={onFechar}>
      <div
        className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <h2 className="text-lg font-bold text-brand-900">Detalhe da consulta</h2>
          <button
            onClick={onFechar}
            className="rounded-md border border-slate-300 px-2 py-1 text-sm"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>
        {erro && (
          <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
        )}
        {!consulta ? (
          <p className="text-sm text-slate-500">Carregando…</p>
        ) : (
          <>
            <p className="font-mono text-sm font-semibold text-brand-700">{consulta.numero}</p>
            <h3 className="mt-1 text-xl font-bold">{consulta.titulo}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <StatusBadge status={consulta.status} />
              <PrioridadeBadge prioridade={consulta.prioridade} />
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {consulta.tipoAtividade}
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-700">{consulta.descricao}</p>

            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Cliente</dt>
                <dd>{consulta.cliente}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Projeto</dt>
                <dd>{consulta.projeto}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Origem</dt>
                <dd>{consulta.origem}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Responsável</dt>
                <dd>{consulta.responsavel}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Criada em</dt>
                <dd>{formatarData(consulta.dataCriacao)}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-400">Previsão</dt>
                <dd>{formatarData(consulta.previsao)}</dd>
              </div>
            </dl>

            <div className="mt-5">
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-medium">Progresso</span>
                <span className="font-bold">{consulta.progresso}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200">
                <div
                  className="h-2.5 rounded-full bg-teal-500"
                  style={{ width: `${consulta.progresso}%` }}
                />
              </div>
            </div>

            {podeEditar && (
              <div className="mt-6 rounded-lg border border-slate-200 p-4">
                <h4 className="mb-3 text-sm font-bold">Atualizar consulta</h4>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as StatusConsulta)}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                    >
                      {STATUS_LIST.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      Progresso: {progresso}%
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={progresso}
                      onChange={(e) => setProgresso(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <button
                    onClick={salvar}
                    disabled={salvando}
                    className="rounded-md bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    {salvando ? "Salvando…" : "Salvar alterações"}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6">
              <h4 className="mb-2 text-sm font-bold">Histórico</h4>
              {historico.length === 0 ? (
                <p className="text-sm text-slate-500">Sem registros de histórico.</p>
              ) : (
                <ul className="space-y-3">
                  {historico.map((h) => (
                    <li key={h.id} className="border-l-2 border-brand-300 pl-3 text-sm">
                      <p className="font-semibold">
                        {h.acao} <span className="font-normal text-slate-500">· {h.autor}</span>
                      </p>
                      <p className="text-slate-600">{h.detalhe}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(h.data).toLocaleString("pt-BR")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
