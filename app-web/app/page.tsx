"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import ConsultaDrawer, {
  PrioridadeBadge,
  StatusBadge,
  formatarData,
} from "@/components/ConsultaDrawer";
import type {
  Consulta,
  NivelAcesso,
  Prioridade,
  Sessao,
  TipoAtividade,
  Usuario,
} from "@/lib/types";
import { NIVEIS_LABEL, ORIGENS, STATUS_LIST, TIPOS_ATIVIDADE } from "@/lib/types";

type Aba = "painel" | "triagem" | "admin";

interface Stats {
  total: number;
  porStatus: Record<string, number>;
  porOrigem: Record<string, number>;
  concluidas: number;
  novas: number;
  emExecucao: number;
  progressoMedio: number;
}

export default function Dashboard() {
  const router = useRouter();
  const [usuario, setUsuario] = useState<Sessao | null>(null);
  const [aba, setAba] = useState<Aba>("painel");
  const [consultas, setConsultas] = useState<Consulta[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);

  // Filtros do painel
  const [busca, setBusca] = useState("");
  const [fOrigem, setFOrigem] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fPrioridade, setFPrioridade] = useState("");

  const [detalheId, setDetalheId] = useState<number | null>(null);
  const [dragId, setDragId] = useState<number | null>(null);
  const [salvandoOrdem, setSalvandoOrdem] = useState(false);

  const podeReordenar = usuario?.nivel === "moderador" || usuario?.nivel === "administrador";
  const podeTriar = podeReordenar;
  const ehAdmin = usuario?.nivel === "administrador";
  const filtrosAtivos = Boolean(busca || fOrigem || fStatus || fPrioridade);

  const carregar = useCallback(async () => {
    const [rMe, rConsultas, rStats] = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/consultas"),
      fetch("/api/admin/stats"),
    ]);
    if (!rMe.ok) {
      router.push("/login");
      return;
    }
    const me = await rMe.json();
    setUsuario(me.usuario);
    if (rConsultas.ok) {
      const d = await rConsultas.json();
      setConsultas(d.consultas || []);
    } else {
      setErro("Não foi possível carregar as consultas.");
    }
    if (rStats.ok) setStats(await rStats.json());
    setCarregando(false);
  }, [router]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function sair() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const filtradas = useMemo(() => {
    const q = busca.toLowerCase();
    return consultas.filter((c) => {
      if (q && ![c.numero, c.titulo, c.cliente, c.projeto, c.responsavel, c.descricao].join(" ").toLowerCase().includes(q)) return false;
      if (fOrigem && c.origem !== fOrigem) return false;
      if (fStatus && c.status !== fStatus) return false;
      if (fPrioridade && c.prioridade !== fPrioridade) return false;
      return true;
    });
  }, [consultas, busca, fOrigem, fStatus, fPrioridade]);

  const novas = useMemo(() => consultas.filter((c) => c.status === "Nova"), [consultas]);

  // --- Drag and drop (HTML5) para reordenar a fila ---
  function onDragStart(id: number) {
    if (!podeReordenar || filtrosAtivos) return;
    setDragId(id);
  }
  function onDragOver(e: React.DragEvent, id: number) {
    e.preventDefault();
    if (dragId === null || dragId === id || filtrosAtivos) return;
    setConsultas((atual) => {
      const lista = [...atual];
      const de = lista.findIndex((c) => c.id === dragId);
      const para = lista.findIndex((c) => c.id === id);
      if (de < 0 || para < 0) return atual;
      const [movida] = lista.splice(de, 1);
      lista.splice(para, 0, movida);
      return lista;
    });
  }
  async function onDrop() {
    if (dragId === null) return;
    setDragId(null);
    setSalvandoOrdem(true);
    const res = await fetch("/api/consultas/ordem", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: consultas.map((c) => c.id) }),
    });
    setSalvandoOrdem(false);
    if (!res.ok) {
      setErro("Falha ao salvar a nova ordem da fila.");
      carregar();
    }
  }

  if (carregando || !usuario) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-slate-500">Carregando painel…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header usuario={usuario} onSair={sair} />

      <main className="mx-auto max-w-7xl px-4 py-6">
        {erro && (
          <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
        )}

        {/* Abas */}
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            onClick={() => setAba("painel")}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${aba === "painel" ? "bg-brand-800 text-white" : "bg-white text-slate-600 border border-slate-300"}`}
          >
            Painel de Consultas
          </button>
          {podeTriar && (
            <button
              onClick={() => setAba("triagem")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${aba === "triagem" ? "bg-brand-800 text-white" : "bg-white text-slate-600 border border-slate-300"}`}
            >
              Triagem {novas.length > 0 && `(${novas.length} novas)`}
            </button>
          )}
          {ehAdmin && (
            <button
              onClick={() => setAba("admin")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${aba === "admin" ? "bg-brand-800 text-white" : "bg-white text-slate-600 border border-slate-300"}`}
            >
              Administração
            </button>
          )}
        </div>

        {aba === "painel" && (
          <Painel
            consultas={filtradas}
            total={consultas.length}
            stats={stats}
            busca={busca}
            setBusca={setBusca}
            fOrigem={fOrigem}
            setFOrigem={setFOrigem}
            fStatus={fStatus}
            setFStatus={setFStatus}
            fPrioridade={fPrioridade}
            setFPrioridade={setFPrioridade}
            podeReordenar={podeReordenar}
            filtrosAtivos={filtrosAtivos}
            salvandoOrdem={salvandoOrdem}
            onDragStart={onDragStart}
            onDragOver={onDragOver}
            onDrop={onDrop}
            onAbrir={setDetalheId}
          />
        )}

        {aba === "triagem" && podeTriar && (
          <Triagem novas={novas} onAtualizado={carregar} />
        )}

        {aba === "admin" && ehAdmin && <Admin stats={stats} onAtualizado={carregar} />}
      </main>

      {detalheId !== null && (
        <ConsultaDrawer
          consultaId={detalheId}
          podeEditar={podeReordenar}
          onFechar={() => setDetalheId(null)}
          onAtualizado={carregar}
        />
      )}
    </div>
  );
}

/* ------------------------------ PAINEL ------------------------------ */

function Painel(props: {
  consultas: Consulta[];
  total: number;
  stats: Stats | null;
  busca: string;
  setBusca: (v: string) => void;
  fOrigem: string;
  setFOrigem: (v: string) => void;
  fStatus: string;
  setFStatus: (v: string) => void;
  fPrioridade: string;
  setFPrioridade: (v: string) => void;
  podeReordenar: boolean;
  filtrosAtivos: boolean;
  salvandoOrdem: boolean;
  onDragStart: (id: number) => void;
  onDragOver: (e: React.DragEvent, id: number) => void;
  onDrop: () => void;
  onAbrir: (id: number) => void;
}) {
  const p = props;
  return (
    <div>
      {p.stats && (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <CardStat titulo="Total de consultas" valor={String(p.stats.total)} />
          <CardStat titulo="Novas" valor={String(p.stats.novas)} />
          <CardStat titulo="Em execução" valor={String(p.stats.emExecucao)} />
          <CardStat titulo="Progresso médio" valor={`${p.stats.progressoMedio}%`} />
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm">
        <div className="min-w-56 flex-1">
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
            Buscar
          </label>
          <input
            value={p.busca}
            onChange={(e) => p.setBusca(e.target.value)}
            placeholder="Nº, título, cliente, projeto, responsável…"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <Filtro label="Origem" value={p.fOrigem} onChange={p.setFOrigem} opcoes={[...ORIGENS]} />
        <Filtro label="Status" value={p.fStatus} onChange={p.setFStatus} opcoes={[...STATUS_LIST]} />
        <Filtro label="Prioridade" value={p.fPrioridade} onChange={p.setFPrioridade} opcoes={["Alta", "Média", "Baixa"]} />
        <p className="text-sm text-slate-500">
          {p.consultas.length} de {p.total} consultas
          {p.salvandoOrdem ? " · salvando ordem…" : ""}
        </p>
      </div>

      {p.podeReordenar && !p.filtrosAtivos && (
        <p className="mb-2 text-sm text-slate-500">
          Arraste as linhas para reordenar a fila de atendimento. A ordem é salva
          automaticamente. (Desativado enquanto houver busca ou filtro.)
        </p>
      )}

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b bg-slate-50 text-left text-xs uppercase text-slate-500">
              <th className="px-3 py-3">Nº / ID</th>
              <th className="px-3 py-3">Título</th>
              <th className="px-3 py-3">Cliente</th>
              <th className="px-3 py-3">Projeto</th>
              <th className="px-3 py-3">Origem</th>
              <th className="px-3 py-3">Tipo de atividade</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Prioridade</th>
              <th className="px-3 py-3">Progresso</th>
              <th className="px-3 py-3">Responsável</th>
              <th className="px-3 py-3">Criação</th>
              <th className="px-3 py-3">Previsão</th>
            </tr>
          </thead>
          <tbody>
            {p.consultas.map((c) => (
              <tr
                key={c.id}
                draggable={p.podeReordenar && !p.filtrosAtivos}
                onDragStart={() => p.onDragStart(c.id)}
                onDragOver={(e) => p.onDragOver(e, c.id)}
                onDrop={p.onDrop}
                onClick={() => p.onAbrir(c.id)}
                className={`cursor-pointer border-b hover:bg-brand-50 ${p.podeReordenar && !p.filtrosAtivos ? "cursor-grab active:cursor-grabbing" : ""}`}
              >
                <td className="px-3 py-2.5 font-mono text-xs font-semibold">{c.numero}</td>
                <td className="max-w-64 px-3 py-2.5 font-medium">{c.titulo}</td>
                <td className="px-3 py-2.5">{c.cliente}</td>
                <td className="max-w-48 px-3 py-2.5 text-slate-600">{c.projeto}</td>
                <td className="px-3 py-2.5">{c.origem}</td>
                <td className="px-3 py-2.5 text-slate-600">{c.tipoAtividade}</td>
                <td className="px-3 py-2.5"><StatusBadge status={c.status} /></td>
                <td className="px-3 py-2.5"><PrioridadeBadge prioridade={c.prioridade} /></td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-16 rounded-full bg-slate-200">
                      <div className="h-2 rounded-full bg-teal-500" style={{ width: `${c.progresso}%` }} />
                    </div>
                    <span className="text-xs">{c.progresso}%</span>
                  </div>
                </td>
                <td className="px-3 py-2.5">{c.responsavel}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{formatarData(c.dataCriacao)}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{formatarData(c.previsao)}</td>
              </tr>
            ))}
            {p.consultas.length === 0 && (
              <tr>
                <td colSpan={12} className="px-3 py-8 text-center text-slate-500">
                  Nenhuma consulta encontrada com esses filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CardStat({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase text-slate-400">{titulo}</p>
      <p className="mt-1 text-2xl font-bold text-brand-900">{valor}</p>
    </div>
  );
}

function Filtro({
  label,
  value,
  onChange,
  opcoes,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  opcoes: string[];
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-slate-300 px-3 py-2 text-sm"
      >
        <option value="">Todas</option>
        {opcoes.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

/* ------------------------------ TRIAGEM ------------------------------ */

function Triagem({ novas, onAtualizado }: { novas: Consulta[]; onAtualizado: () => void }) {
  const [msg, setMsg] = useState("");
  const [processando, setProcessando] = useState<number | null>(null);
  const [manual, setManual] = useState<Record<number, { tipo: TipoAtividade; prioridade: Prioridade }>>({});

  async function triarAutomatica(c: Consulta) {
    setProcessando(c.id);
    const res = await fetch(`/api/consultas/${c.id}/triagem`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modo: "automatica" }),
    });
    const d = await res.json();
    setProcessando(null);
    if (!res.ok) {
      setMsg(d.erro || "Falha na triagem.");
      return;
    }
    setMsg(`${c.numero}: ${d.detalhe}`);
    onAtualizado();
  }

  async function triarTodas() {
    for (const c of novas) {
      await fetch(`/api/consultas/${c.id}/triagem`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modo: "automatica" }),
      });
    }
    setMsg(`Triagem automática concluída para ${novas.length} consulta(s) nova(s).`);
    onAtualizado();
  }

  async function triarManual(c: Consulta) {
    const m = manual[c.id];
    if (!m) return;
    setProcessando(c.id);
    const res = await fetch(`/api/consultas/${c.id}/triagem`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modo: "manual", tipoAtividade: m.tipo, prioridade: m.prioridade }),
    });
    const d = await res.json();
    setProcessando(null);
    if (!res.ok) {
      setMsg(d.erro || "Falha na triagem.");
      return;
    }
    setMsg(`${c.numero}: ${d.detalhe}`);
    onAtualizado();
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-brand-900">Triagem de consultas novas</h2>
          <p className="text-sm text-slate-500">
            Classifique por regras automáticas (palavras-chave do título/descrição) ou
            manualmente. A triagem fica registrada no histórico da consulta.
          </p>
        </div>
        {novas.length > 0 && (
          <button
            onClick={triarTodas}
            className="rounded-md bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-500"
          >
            Triagem automática de todas ({novas.length})
          </button>
        )}
      </div>
      {msg && (
        <p className="mb-4 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{msg}</p>
      )}
      {novas.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-slate-500 shadow-sm">
          Nenhuma consulta nova aguardando triagem.
        </p>
      ) : (
        <div className="space-y-3">
          {novas.map((c) => {
            const m = manual[c.id] || { tipo: "Dimensionamento de turbina" as TipoAtividade, prioridade: "Média" as Prioridade };
            return (
              <div key={c.id} className="rounded-xl bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-semibold text-brand-700">{c.numero}</p>
                    <h3 className="font-bold">{c.titulo}</h3>
                    <p className="text-sm text-slate-500">
                      {c.cliente} · {c.projeto} · Origem: {c.origem} · Criada em {formatarData(c.dataCriacao)}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">{c.descricao}</p>
                  </div>
                  <button
                    onClick={() => triarAutomatica(c)}
                    disabled={processando === c.id}
                    className="whitespace-nowrap rounded-md bg-brand-800 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    {processando === c.id ? "Classificando…" : "Triagem automática (simulação)"}
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-end gap-2 border-t pt-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Tipo de atividade</label>
                    <select
                      value={m.tipo}
                      onChange={(e) => setManual({ ...manual, [c.id]: { ...m, tipo: e.target.value as TipoAtividade } })}
                      className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                    >
                      {TIPOS_ATIVIDADE.filter((t) => t !== "Não classificado").map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Prioridade</label>
                    <select
                      value={m.prioridade}
                      onChange={(e) => setManual({ ...manual, [c.id]: { ...m, prioridade: e.target.value as Prioridade } })}
                      className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                    >
                      <option value="Alta">Alta</option>
                      <option value="Média">Média</option>
                      <option value="Baixa">Baixa</option>
                    </select>
                  </div>
                  <button
                    onClick={() => triarManual(c)}
                    disabled={processando === c.id}
                    className="rounded-md border border-brand-800 px-3 py-1.5 text-sm font-semibold text-brand-800 hover:bg-brand-50 disabled:opacity-60"
                  >
                    Classificar / encaminhar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* --------------------------- ADMINISTRAÇÃO --------------------------- */

function Admin({ stats, onAtualizado }: { stats: Stats | null; onAtualizado: () => void }) {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [solicitacoes, setSolicitacoes] = useState<Array<{ id: number; nome: string; email: string; usuarioDesejado: string; justificativa: string; data: string }>>([]);
  const [msg, setMsg] = useState("");
  const [logSap, setLogSap] = useState<string[]>([]);
  const [sapRodando, setSapRodando] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  const carregarUsuarios = useCallback(async () => {
    const res = await fetch("/api/admin/usuarios");
    if (res.ok) {
      const d = await res.json();
      setUsuarios(d.usuarios || []);
      setSolicitacoes(d.solicitacoes || []);
    }
  }, []);

  useEffect(() => {
    carregarUsuarios();
  }, [carregarUsuarios]);

  async function alterarUsuario(u: Usuario, patch: { nivel?: NivelAcesso; ativo?: boolean }) {
    const res = await fetch(`/api/admin/usuarios/${encodeURIComponent(u.username)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const d = await res.json();
      setMsg(d.erro || "Falha ao atualizar usuário.");
      return;
    }
    setMsg(`Usuário ${u.username} atualizado.`);
    carregarUsuarios();
  }

  async function sincronizarSap() {
    setSapRodando(true);
    setLogSap(["Iniciando sincronização com o SAP (simulação)…"]);
    const res = await fetch("/api/admin/sap-sync", { method: "POST" });
    const d = await res.json();
    setSapRodando(false);
    if (!res.ok) {
      setLogSap([`Erro: ${d.erro || "falha na sincronização."}`]);
      return;
    }
    // Exibe o log passo a passo.
    setLogSap([]);
    for (const linha of d.log as string[]) {
      await new Promise((r) => setTimeout(r, 450));
      setLogSap((atual) => [...atual, linha]);
    }
    setMsg(
      `SAP sincronizado: ${d.resumo.atualizadas} atualizada(s), ${d.resumo.encerradas} encerrada(s).`,
    );
    onAtualizado();
  }

  async function rodarSeed() {
    const res = await fetch("/api/admin/seed", { method: "POST" });
    const d = await res.json();
    if (!res.ok) {
      setMsg(d.erro || "Falha ao aplicar o seed.");
      return;
    }
    setMsg(`Seed aplicado (${d.modo}): ${d.consultas} consultas.`);
    onAtualizado();
    carregarUsuarios();
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-brand-900">Administração</h2>
      {msg && (
        <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{msg}</p>
      )}

      {stats && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <CardStat titulo="Total" valor={String(stats.total)} />
          <CardStat titulo="Concluídas" valor={String(stats.concluidas)} />
          <CardStat titulo="Progresso médio" valor={`${stats.progressoMedio}%`} />
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-400">Por status</p>
            <ul className="mt-1 text-sm">
              {Object.entries(stats.porStatus).map(([s, n]) => (
                <li key={s} className="flex justify-between">
                  <span>{s}</span>
                  <b>{n}</b>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-400">Por origem</p>
            <ul className="mt-1 text-sm">
              {Object.entries(stats.porOrigem).map(([s, n]) => (
                <li key={s} className="flex justify-between">
                  <span>{s}</span>
                  <b>{n}</b>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-400">Banco de dados</p>
            <p className="mt-1 text-sm">
              {process.env.NEXT_PUBLIC_DB_MODE || "Modo em memória (sem DATABASE_URL) ou Postgres, conforme o ambiente."}
            </p>
            <button
              onClick={rodarSeed}
              className="mt-3 rounded-md bg-slate-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Reaplicar seed
            </button>
          </div>
        </div>
      )}

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h3 className="mb-3 font-bold">Integração SAP (simulação)</h3>
        <p className="mb-3 text-sm text-slate-500">
          Simula a sincronização com o SAP: busca consultas aguardando o SAP, atualiza a
          base local e encerra as concluídas. Nenhuma chamada real ao SAP é feita.
        </p>
        <button
          onClick={sincronizarSap}
          disabled={sapRodando}
          className="rounded-md bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {sapRodando ? "Sincronizando…" : "Sincronizar agora"}
        </button>
        {logSap.length > 0 && (
          <div
            ref={logRef}
            className="mt-3 max-h-56 overflow-y-auto rounded-md bg-slate-900 p-3 font-mono text-xs leading-relaxed text-green-300"
          >
            {logSap.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h3 className="mb-3 font-bold">Gestão de usuários</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Usuário</th>
                <th className="py-2 pr-3">Nome</th>
                <th className="py-2 pr-3">E-mail</th>
                <th className="py-2 pr-3">Nível de acesso</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Ação</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.username} className="border-b">
                  <td className="py-2 pr-3 font-mono font-semibold">{u.username}</td>
                  <td className="py-2 pr-3">{u.nome}</td>
                  <td className="py-2 pr-3 text-slate-600">{u.email}</td>
                  <td className="py-2 pr-3">
                    <select
                      value={u.nivel}
                      onChange={(e) =>
                        alterarUsuario(u, { nivel: e.target.value as NivelAcesso })
                      }
                      className="rounded-md border border-slate-300 px-2 py-1 text-sm"
                    >
                      {(Object.keys(NIVEIS_LABEL) as NivelAcesso[]).map((n) => (
                        <option key={n} value={n}>
                          {NIVEIS_LABEL[n]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.ativo ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}
                    >
                      {u.ativo ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td className="py-2 pr-3">
                    <button
                      onClick={() => alterarUsuario(u, { ativo: !u.ativo })}
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold hover:bg-slate-50"
                    >
                      {u.ativo ? "Desativar" : "Ativar"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h3 className="mb-3 font-bold">Solicitações de acesso</h3>
        {solicitacoes.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhuma solicitação de acesso registrada nesta sessão.
          </p>
        ) : (
          <ul className="space-y-2 text-sm">
            {solicitacoes.map((s) => (
              <li key={s.id} className="rounded-md border border-slate-200 p-3">
                <b>{s.nome}</b> ({s.email}) — usuário desejado:{" "}
                <code className="font-mono">{s.usuarioDesejado}</code>
                {s.justificativa && <p className="text-slate-600">{s.justificativa}</p>}
                <p className="text-xs text-slate-400">
                  {new Date(s.data).toLocaleString("pt-BR")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
