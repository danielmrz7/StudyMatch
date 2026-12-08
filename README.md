# StudyMatch

Plataforma web para conexão entre estudantes, formação de grupos de estudo e colaboração acadêmica.

Projeto desenvolvido para a disciplina de Programação Web, seguindo os padrões e conteúdos apresentados nas receitas 13 a 21.

## Objetivo

Permitir que estudantes encontrem grupos de estudo por disciplina, solicitem participação, compartilhem materiais, publiquem discussões e organizem encontros.

## Tecnologias utilizadas (conforme receitas)

- **Next.js (App Router)** — estrutura de rotas em `app/` (receitas 13–15)
- **React** (componentes de servidor e de cliente)
- **Server Actions** (`"use server"`) para operações no servidor (receita 21 / padrão do projeto)
- **MySQL** com `serverless-mysql` para persistência (receita 22)
- **dotenv** para variáveis de ambiente
- **CSS global** (`app/globals.css`) para estilização

## Mapeamento das receitas 13–21 no projeto

- **Receita 13 (Next.js básico, App Router, layout/page):** estrutura `app/layout.js`, `app/page.js`, rotas por pastas.
- **Receita 14 (componentes, composição):** componentes e páginas organizados por rota; reaproveitamento de layout.
- **Receita 15 (layouts aninhados/navegação):** `RootLayout` com navegação global via `next/link`; layouts por segmento quando aplicável.
- **Receita 16 (data fetching no servidor):** páginas server-side async consultando dados no servidor; filtros por **rotas dinâmicas** (`/groups/disciplina/[id]`, `/groups/busca/[termo]`) e `searchParams` para mensagens de feedback.
- **Receita 17 (formulários):** formulários de filtro e de conteúdo; filtros redirecionam para as rotas dinâmicas equivalentes.
- **Receita 18 (Client Components, hooks, interação):** padrão de interação compreendido; projeto priorizou Server Components + Server Actions (mantendo simplicidade).
- **Receita 19 (Route Handlers / API):** estrutura do App Router compatível; operações principais implementadas via Server Actions (padrão consolidado na 21).
- **Receita 20:** não havia pasta `receita20` no material disponível; composição server/client considerada pelo conjunto das receitas seguintes.
- **Receita 21 (Server Actions):** ações em `app/actions/*` com `"use server"`, validação no servidor, `redirect`/`revalidatePath`, formulários chamando actions.
- **Receita 22 (MySQL + serverless-mysql + migration):** `lib/db.js`, `scripts/migration-db.js` com `dotenv` e criação de tabelas.
- **Receita 23 (SWR):** referência de evolução; não adotado para manter o projeto simples e fiel ao núcleo 13–22.

> Observação: as pastas `receita13` a `receita23` (exceto 20, ausente) foram usadas como referência de análise.

## Funcionalidades implementadas

- Cadastro, login, logout e sessão por cookie (hash SHA-256 para senha, sessão em banco)
- Controle de acesso (usuário autenticado / administrador) validado no servidor
- Perfil do estudante (consulta e edição)
- CRUD de disciplinas (admin)
- CRUD/listagem de grupos de estudo (criação por administrador; remoção administrativa)
- Catálogo público de grupos com filtro por disciplina/busca
- Rotas dinâmicas por ID: `/groups/[id]`, `/login/[role]`, `/dashboard/[userId]`, `/users/[id]`, filtros de grupos e páginas de detalhe do admin
- Solicitação de participação com status PENDENTE/APROVADA/REJEITADA
- Aprovação/rejeição de solicitações pelo administrador (com registro de decisor e data)
- Área interna do grupo (membros aprovados): publicações, comentários, materiais
- Encontros de estudo por grupo
- Painel do estudante e painel administrativo

## Regras de negócio atendidas (resumo)

- Grupos públicos para visualização; participação interna apenas para membros aprovados
- Solicitação depende de aprovação de administrador (criador não aprova)
- Sem duplicidade de solicitação por grupo/usuário
- Capacidade máxima respeitada
- Verificações de permissão no servidor (não apenas na interface)
- Histórico de solicitações preservado

## Como executar

### 1. Pré-requisitos
- Node.js 18+
- MySQL em execução

### 2. Configuração
Crie um arquivo `.env.local` na raiz (baseie-se em `.env.local.example`):

```env
HOST=localhost
DATABASE=studymatch
DBUSERNAME=root
DBPASSWORD=sua_senha
DBPORT=3306
```

Crie o banco de dados no MySQL (se necessário):

```sql
CREATE DATABASE studymatch CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Instalar dependências
```bash
npm install
```

### 4. Rodar a migration (cria tabelas e dados iniciais)
```bash
npm run migrate
```

### 5. Iniciar o servidor de desenvolvimento
```bash
npm run dev
```

Acesse: http://localhost:3000

## Contas de teste (criadas pela migration)

- **Administrador:** `admin@studymatch.com` / `admin123`
- **Estudante:** `ana@studymatch.com` / `aluno123`

## Estrutura principal

```
app/
  actions/        # Server Actions (auth, grupos, conteúdo, admin)
  admin/          # Páginas administrativas
  dashboard/      # Painel do estudante
  groups/         # Listagem, criação e detalhe do grupo
  login/ register/
  layout.js       # Layout global e navegação
  page.js         # Home
  globals.css
lib/
  db.js           # Conexão MySQL (serverless-mysql)
  auth.js         # Sessão/autenticação e guards
  format.js       # Formatação de datas
scripts/
  migration-db.js              # Criação de tabelas e seed
  cleanup-admin-memberships.js # Remove vínculos antigos de admin como membro/aluno
```

## Documentação

- [`DOCUMENTACAO.md`](./DOCUMENTACAO.md) — documentação técnica completa (rotas, actions, autenticação, banco, regras de negócio).
- [`DIAGRAMA-BANCO.md`](./DIAGRAMA-BANCO.md) — diagrama ER (Mermaid/crow's foot), cardinalidades, dicionário de dados e índices.

## Observações

- O cadastro público cria apenas usuários com papel `STUDENT`. O administrador inicial é criado pela migration.
- Administradores criam e moderam grupos, mas nunca aparecem como participantes/matriculados: apenas usuários `STUDENT` entram em listas, contagens e solicitações. Para limpar vínculos criados antes dessa regra, rode `npm run cleanup:admin-memberships`.
- Para produção, recomenda-se substituir o hash SHA-256 por um algoritmo de senha dedicado (ex.: bcrypt) e configurar variáveis seguras.