# Gestão de Consultas Técnicas — versão modernizada (TCC)

Modernização web do sistema legado (VB6 → web) de consultas técnicas da engenharia
de aplicação: solicitações da equipe comercial para a engenharia, base para soluções
em **turbinas a vapor** e **redutores industriais**.

Repositório original (TCC): https://github.com/thiagoqmartins/Redesign-de-um-Sistema-de-Consultas

## Stack

- **Next.js 14** (App Router) + **React 18** + **TypeScript**
- **Tailwind CSS 3** + PostCSS
- **Postgres** (`pg`) via `DATABASE_URL` — com fallback para dados do seed em memória
- **bcryptjs** para as senhas das contas demo
- Sessão simples em cookie `httpOnly` assinado com HMAC (sem JWT elaborado)

## Como rodar

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de produção
npm run start      # serve o build
```

### Variáveis de ambiente

Copie `.env.example` para `.env.local` e ajuste:

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `DATABASE_URL` | Não | Conexão Postgres (Vercel Postgres / Neon). **Sem ela, o app usa os dados fictícios do seed em memória** — dá para rodar e demonstrar sem banco nenhum. |
| `SESSION_SECRET` | Não | Segredo para assinar o cookie de sessão. Troque em produção. |

### Seed do banco

Com `DATABASE_URL` configurada:

```bash
node scripts/seed.mjs
```

Cria as tabelas `consultas`, `usuarios` e `historico`, limpa o conteúdo anterior e
insere o seed determinístico: **128 consultas fictícias**, 5 usuários e histórico.
Idempotente — pode rodar quantas vezes quiser.

Também é possível reaplicar o seed pelo painel (aba **Administração**, botão
“Reaplicar seed”, ou `POST /api/admin/seed` logado como admin).

## Contas de demonstração

Todas com senha **`demo123`** (mostradas na tela de login):

| Usuário | Nível | Permissões |
| --- | --- | --- |
| `admin` | Administrador | Tudo + gestão de usuários, SAP e seed |
| `moderador` | Moderador | Painel, triagem e reordenação da fila |
| `visualizador` | Visualizador | Somente leitura do painel |

## Funcionalidades

- **Login** com 3 níveis de acesso; link “Solicitar acesso” abre um modal que
  registra o pedido em memória (sem envio real) e mostra protocolo de confirmação.
- **Painel de Consultas**: tabela com busca por texto e filtros por origem, status
  e prioridade; colunas nº/ID, título, cliente, projeto, origem, tipo de atividade,
  status, prioridade, progresso %, responsável, data de criação e previsão.
  Clique na linha abre o detalhe (drawer) com descrição, histórico e progresso
  (moderador/admin pode atualizar status e progresso).
- **Reordenação da fila** por drag and drop (HTML5, sem lib externa), persistida
  via `PATCH /api/consultas/ordem` — só moderador/admin; desativada com filtros ativos.
- **Triagem**: lista de consultas “Novas” com “Triagem automática (simulação)” —
  classifica por regras de palavras-chave (título/descrição → tipo de atividade e
  prioridade) — e classificação manual. A triagem é registrada no histórico.
- **Administração** (só admin): gestão de usuários (trocar nível, ativar/desativar),
  painel **Integração SAP (simulação)** com “Sincronizar agora” e log passo a passo,
  estatísticas (total, por status, por origem) e solicitações de acesso.
- **Header** em todas as páginas internas com a logo, o nome do sistema, usuário
  logado, nível e botão Sair.

## API

| Rota | Descrição |
| --- | --- |
| `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` | Autenticação por cookie |
| `POST /api/auth/solicitar-acesso` | Registra pedido de acesso (em memória) |
| `GET /api/consultas?q=&origem=&status=&prioridade=` | Lista (exige login) |
| `GET /api/consultas/[id]` · `PATCH /api/consultas/[id]` | Detalhe / atualização |
| `PATCH /api/consultas/ordem` | Reordena a fila |
| `POST /api/consultas/[id]/triagem` | Triagem automática ou manual |
| `GET /api/admin/stats` | Estatísticas |
| `GET /api/admin/usuarios` · `PATCH /api/admin/usuarios/[username]` | Gestão de usuários |
| `POST /api/admin/seed` | Reaplica o seed (admin) |
| `POST /api/admin/sap-sync` | Simulação de sincronização SAP (admin) |

## Dados

Todos os clientes, projetos e responsáveis são **fictícios** (ex.: Indústria
Metalúrgica Atlas, Usina Santa Clara). Nenhuma empresa ou marca real é usada.
O seed é determinístico: `lib/seed.ts` (usado pelo app) e `scripts/seed.mjs`
(usado para o Postgres) geram os mesmos 128 registros.

## Logo

`public/logo.svg` — marca vetorial recriada a partir da referência gerada para o
projeto: engrenagem + rotor de turbina + checkmark, gradiente azul profundo → teal.
Usada no header e na tela de login.
