"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

const CONTAS_DEMO = [
  { usuario: "admin", nivel: "Administrador — acesso total" },
  { usuario: "moderador", nivel: "Moderador — triagem e fila" },
  { usuario: "visualizador", nivel: "Visualizador — somente leitura" },
];

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  // Modal "Solicitar acesso"
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    nome: "",
    email: "",
    usuarioDesejado: "",
    justificativa: "",
  });
  const [solicitacaoMsg, setSolicitacaoMsg] = useState("");

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, senha }),
    });
    const dados = await res.json();
    setCarregando(false);
    if (!res.ok) {
      setErro(dados.erro || "Falha no login.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  function preencher(usuario: string) {
    setUsername(usuario);
    setSenha("demo123");
  }

  async function solicitarAcesso(e: React.FormEvent) {
    e.preventDefault();
    setSolicitacaoMsg("");
    const res = await fetch("/api/auth/solicitar-acesso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const dados = await res.json();
    if (!res.ok) {
      setSolicitacaoMsg(dados.erro || "Não foi possível registrar a solicitação.");
      return;
    }
    setSolicitacaoMsg(
      `${dados.mensagem} Protocolo: ${dados.protocolo}. (Demonstração: nenhum e-mail é enviado.)`,
    );
    setForm({ nome: "", email: "", usuarioDesejado: "", justificativa: "" });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-900 via-brand-800 to-teal-700 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <Image
            src="/logo.svg"
            alt="Logo Gestão de Consultas Técnicas"
            width={96}
            height={96}
            className="mx-auto"
          />
          <h1 className="mt-4 text-2xl font-bold text-brand-900">
            Gestão de Consultas Técnicas
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sistema de consultas técnicas — turbinas a vapor e redutores industriais
          </p>
        </div>

        <form onSubmit={entrar} className="space-y-4">
          <div>
            <label htmlFor="username" className="mb-1 block text-sm font-medium">
              Usuário
            </label>
            <input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
              placeholder="ex.: admin"
              autoComplete="username"
              required
            />
          </div>
          <div>
            <label htmlFor="senha" className="mb-1 block text-sm font-medium">
              Senha
            </label>
            <input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>
          {erro && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
          )}
          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-md bg-brand-800 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {carregando ? "Entrando…" : "Entrar"}
          </button>
        </form>

        <button
          onClick={() => setModal(true)}
          className="mt-3 w-full text-center text-sm font-medium text-brand-700 hover:underline"
        >
          Solicitar acesso
        </button>

        <div className="mt-6 rounded-lg bg-slate-50 p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            Contas de demonstração
          </p>
          <p className="mb-3 text-xs text-slate-500">
            Senha de todas as contas: <code className="font-mono font-bold">demo123</code>.
            Clique em uma conta para preencher.
          </p>
          <div className="space-y-2">
            {CONTAS_DEMO.map((c) => (
              <button
                key={c.usuario}
                onClick={() => preencher(c.usuario)}
                className="flex w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-left text-sm hover:border-brand-500"
              >
                <span className="font-mono font-semibold">{c.usuario}</span>
                <span className="text-xs text-slate-500">{c.nivel}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-brand-900">Solicitar acesso</h2>
            <p className="mb-4 mt-1 text-sm text-slate-500">
              Preencha os dados. O pedido fica registrado para aprovação de um
              administrador (demonstração — nenhum e-mail é enviado).
            </p>
            <form onSubmit={solicitarAcesso} className="space-y-3">
              <input
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Nome completo"
                className="w-full rounded-md border border-slate-300 px-3 py-2"
                required
              />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="E-mail corporativo"
                className="w-full rounded-md border border-slate-300 px-3 py-2"
                required
              />
              <input
                value={form.usuarioDesejado}
                onChange={(e) => setForm({ ...form, usuarioDesejado: e.target.value })}
                placeholder="Usuário desejado"
                className="w-full rounded-md border border-slate-300 px-3 py-2"
                required
              />
              <textarea
                value={form.justificativa}
                onChange={(e) => setForm({ ...form, justificativa: e.target.value })}
                placeholder="Justificativa (área, motivo do acesso)"
                rows={3}
                className="w-full rounded-md border border-slate-300 px-3 py-2"
              />
              {solicitacaoMsg && (
                <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
                  {solicitacaoMsg}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded-md bg-brand-800 py-2 font-semibold text-white hover:bg-brand-700"
                >
                  Enviar solicitação
                </button>
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  className="rounded-md border border-slate-300 px-4 py-2 font-medium"
                >
                  Fechar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
