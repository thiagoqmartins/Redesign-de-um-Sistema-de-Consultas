# Melhoria da Experiência do Usuário no Redesign de um Sistema de Consultas Técnicas em Engenharia

## Um Estudo de Caso em Indústria Mecânica

Trabalho de Conclusão de Curso — Engenharia Mecânica

- **Autor:** Thiago Roberto Querino Martins — Engenheiro Mecânico, Ribeirão Preto/SP
- **Orientador:** Diego Marques de Carvalho — Mestre em Ciência da Computação, MBA USP/Esalq

---

## O problema

Em uma indústria mecânica de grande porte, o fluxo de consultas técnicas — solicitações da equipe comercial para a engenharia de aplicação, base para a elaboração de soluções em **turbinas a vapor e redutores industriais** — era gerenciado por um sistema legado desenvolvido em **Visual Basic 6 (VB6)**.

O VB6 não recebe suporte oficial desde 2008. Na prática, isso significava:

- **Usabilidade precária:** botões representados só por ícones, cuja função só aparecia em tooltip; painéis em linhas e colunas sem indicar o status real de cada solicitação — sem previsão de atendimento, sem aviso de pendência, sem prazo.
- **Segurança e escalabilidade comprometidas:** tecnologia descontinuada, dependência de profissionais cada vez mais escassos e de bibliotecas incompatíveis com sistemas operacionais atuais.
- **Decisão comercial prejudicada:** sem visibilidade do andamento das consultas, a equipe comercial não conseguia prever prazos nem priorizar negociações — e a engenharia sofria com retrabalho e triagem manual.

O sistema até atendia o negócio em linhas gerais, mas custava tempo, gerava erro e travava a evolução tecnológica da empresa.

## O método

Antes de escrever qualquer linha de código, o sistema foi avaliado com dois métodos complementares:

### 1. Avaliação heurística de Nielsen

As 10 heurísticas de usabilidade de Nielsen (1994; 2020) foram aplicadas às telas do sistema legado. As violações mais graves:

- **Visibilidade do status do sistema:** nenhuma indicação de quando o atendimento começaria ou do que estava pendente.
- **Reconhecimento em vez de memorização:** funções escondidas atrás de ícones sem rótulo.
- **Consistência e padronização:** filtros e botões sem padrão visual, quebrando a previsibilidade da interface.

### 2. Pesquisa com os usuários finais

Um questionário foi aplicado a **34 usuários** do sistema — Engenharia (11), Orçamentos (12), Vendas (8) e Gestão de Projetos (3). Desses, **65% usam o sistema diariamente ou mais de uma vez por dia**.

| Indicador | Resultado predominante |
| --- | --- |
| Experiência geral | 50% satisfatória, 32% muito satisfatória |
| Navegação (menus, botões, funcionalidades) | 50% fácil, 44% muito fácil |
| Clareza das informações | 65% consideram a informação bem estruturada |
| Frequência de erros/falhas | 56% relatam erros ocasionais |
| Atendimento das necessidades diárias | 53% afirmam que atende na maioria das vezes |
| Contribuição para a agilidade | 50% indicam que contribui muito |
| Satisfação com suporte e manutenção | 81% satisfeito ou muito satisfeito |
| Expectativa com melhorias | 63% com expectativa muito alta |

As sugestões de melhoria mais pedidas:

- **78%** — melhorar interface e usabilidade
- **70%** — automatizar fluxos e tarefas
- **68%** — reduzir erros e falhas

Nas respostas abertas, os três maiores problemas foram a frequência da triagem, a instabilidade do aplicativo (fechamentos) e a gestão de prioridades — com as palavras **"datas", "prioridade" e "previsão"** dominando a nuvem de palavras. O diagnóstico era claro: o problema não era só a tela, era a falta de previsibilidade do processo inteiro.

## A solução

O sistema foi reconstruído como uma **aplicação web**, com foco em experiência do usuário:

- **Front-end:** HTML, CSS e JavaScript com Bootstrap, seguindo o Manual de Design Corporativo da empresa (cores institucionais) e Google Icons — interface responsiva, padronizada e alinhada à identidade visual.
- **Back-end:** rotas em **Node.js** (Express) e funções em **Python**.
- **Banco de dados:** **SQLite**, substituindo o modelo anterior baseado em arquivos TXT separados por dígitos — mais rápido e confiável.
- **Integração com SAP:** sincronização da base de consultas e finalização das consultas diretamente no SAP.
- **Segurança:** autenticação com senhas criptografadas com **bcrypt**.

### O que a nova versão faz

- **Login e autenticação** com cadastro e recuperação de senha.
- **Gestão de consultas técnicas:** registro, visualização, edição e classificação das solicitações.
- **Triagem automática e manual:** as consultas são classificadas por critérios definidos; quando a automação não consegue concluir, a solicitação vai para o painel de triagem manual.
- **Distribuição automática de atividades:** o sistema balanceia a carga entre os responsáveis conforme a fila e as prioridades.
- **Status de execução em tempo real, em %:** clicando na linha da consulta, o usuário vê o progresso e os detalhes da solicitação.
- **Reordenação por drag and drop:** moderadores reorganizam a ordem de execução arrastando as linhas da tabela.
- **Rotinas automáticas:** atualização da base via SAP, triagem, distribuição, atualização de status e encerramento da consulta no SAP.
- **Três níveis de acesso:** visualização (só acompanha), moderador (triagem e manutenção da ordem) e administrador (controle total, incluindo banco de dados e permissões).
- **Filtros por origem e busca por termos**, para localizar consultas específicas.

Ferramentas de inteligência artificial (ChatGPT) foram usadas como apoio à prototipagem das interfaces, à automação de trechos de código e à sugestão de melhorias de design.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Front-end | HTML, CSS, JavaScript, Bootstrap |
| Back-end | Node.js (Express 5, EJS, express-session), Python |
| Banco de dados | SQLite |
| Segurança | bcrypt, HTTPS com certificado autoassinado |
| Integração | SAP |
| Ferramentas de apoio | ChatGPT (prototipagem e código) |

## Estrutura do repositório

```
.
├── Projeto1/                                # Arquivos iniciais do projeto
└── Redesign-de-um-Sistema-de-Consultas/     # Aplicação redesenhada
    ├── server.js                            # Servidor Node.js/Express (HTTPS, porta 3000)
    ├── package.json                         # Dependências do back-end
    ├── sap_script.py                        # Integração com o SAP
    ├── Public/                              # Front-end (HTML, CSS, JS)
    │   ├── index.html                       # Painel de consultas
    │   ├── login.html                       # Autenticação
    │   ├── admin.html                       # Painel de administração
    │   ├── admin_user.html                  # Gestão de usuários
    │   ├── acessControl.html                # Controle de acessos
    │   ├── triagem.html                     # Painel de triagem
    │   ├── css/  js/  images/
    │   └── noticias.json
    ├── BD/
    │   └── banco_dados.db                   # Banco SQLite
    ├── scripts/                             # Funções Python do back-end
    │   ├── classificacao.py                 # Classificação/triagem
    │   ├── connectSAP.py                    # Conexão com o SAP
    │   ├── createZZ.py                      # Criação de registros no SAP
    │   ├── encerrar_claim.py                # Encerramento da consulta no SAP
    │   ├── atualizar_ordem.py               # Atualização da ordem de execução
    │   ├── verifica_status.py               # Verificação de status
    │   ├── qtd_atividade.py                 # Quantidade de atividades
    │   ├── registro.py  crypto.py  mail.py  keyWord.py  content_claim.py
    │   └── localhost+3.pem                  # Certificado local
    ├── transacoes/
    ├── History/                             # Versões anteriores do servidor
    └── images/
```

## Como rodar

Pré-requisitos: Node.js e Python instalados.

```bash
cd Redesign-de-um-Sistema-de-Consultas
npm install
node server.js
```

O servidor sobe em HTTPS na porta 3000 — acesse `https://localhost:3000`. O certificado é autoassinado (gerado na inicialização), então o navegador exibirá um aviso de segurança: é esperado em ambiente local.

> Os dados do exemplo e a base SQLite em `BD/` são os do ambiente de estudo. A integração com o SAP (`sap_script.py` e `scripts/connectSAP.py`) depende do ambiente corporativo e de credenciais que não fazem parte deste repositório.

## Limitações e trabalhos futuros

A avaliação de usabilidade da solução modernizada em ambiente real de uso não foi conduzida neste trabalho — é a principal limitação registrada e a recomendação imediata para trabalhos futuros, junto com:

- Nova pesquisa de usabilidade com a aplicação implantada, para medir empiricamente os ganhos.
- Mecanismos de previsibilidade de respostas (prazos estimados por consulta).
- Recursos de inteligência artificial no apoio à triagem das consultas técnicas.

## Referências

- GARRETT, J. J. *The elements of user experience*. 2. ed. Berkeley: New Riders, 2011.
- NIELSEN, J. *Usability engineering*. San Francisco: Morgan Kaufmann, 1994.
- NIELSEN, J. *10 Usability Heuristics for User Interface Design*. Nielsen Norman Group, 2020.
- NORMAN, D. *The design of everyday things*. Rev. and expanded ed. New York: Basic Books, 2013.
- PRESSMAN, R. S. *Engenharia de software: uma abordagem profissional*. 8. ed. Porto Alegre: AMGH, 2019.
- IRANI, Z.; et al. *Legacy systems and digital transformation: challenges and strategies*. Journal of Information Systems, 2023.
