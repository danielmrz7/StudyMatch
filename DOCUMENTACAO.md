# StudyMatch — Documentação Técnica do Projeto

> Documento gerado a partir da leitura do código-fonte em `app/`, `lib/`, `scripts/` e dos arquivos de configuração na raiz.
> Última atualização: 08/12/2026.

## 1. Visão geral

**StudyMatch** é uma aplicação web para conectar estudantes, formar grupos de estudo e organizar colaboração acadêmica (discussões, materiais e encontros).

| Item | Valor |
|---|---|
| Nome do pacote | `studymatch` (v1.0.0) |
| Framework | Next.js `^16.4.6` (App Router) |
| UI | React `^19.1.0` + CSS global |
| Linguagem | JavaScript (sem TypeScript) |
| Banco de dados | MySQL (via `serverless-mysql`) |
| Autenticação | Sessão própria em banco + cookie `httpOnly` |
| Mutações | Server Actions (`"use server"`) |
| Estilização | `app/globals.css` (classes utilitárias próprias, sem Tailwind) |
| Tamanho aproximado | 36 arquivos `.js` em `app/`, `lib/` e `scripts/` (~2.550 linhas) |

O projeto segue a estrutura de **Server Components por padrão**, com apenas **um Client Component** (`app/components/Form.js`). Não há Redux, Zustand, SWR, React Query, API Routes nem middleware.

---

## 2. Stack e dependências

### Dependências de produção (`package.json`)

| Pacote | Versão | Uso |
|---|---|---|
| `next` | `^16.4.6` | Framework, roteamento, Server Actions, renderização no servidor |
| `react` / `react-dom` | `^19.1.0` | Componentes, `useFormStatus` |
| `serverless-mysql` | `^2.1.0` | Pool/conexão MySQL com foco em ambientes serverless |
| `dotenv` | `^16.4.5` | Carregar `.env.local` nos scripts de CLI |

### Scripts npm

```bash
npm run dev                        # next dev
npm run build                      # next build
npm run start                      # next start
npm run migrate                    # recria o schema e insere dados de exemplo
npm run cleanup:admin-memberships  # remove admins de group_members/membership_requests
```

Não há scripts de `lint`, `test` ou `typecheck`, nem arquivos de ESLint/Prettier/TypeScript.

### Configurações relevantes

---

## 3. Como executar

1. Ter **Node.js 18+** e um **MySQL** acessível.
2. Criar o banco:

   ```sql
   CREATE DATABASE studymatch CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

3. Configurar `.env.local` (baseado em `.env.local.example`):

   ```env
   HOST=localhost
   DATABASE=studymatch
   DBUSERNAME=root
   DBPASSWORD=sua_senha
   DBPORT=3306
   # true para MySQL em nuvem que exige SSL (ex.: TiDB Cloud)
   DB_SSL=false
   ```

4. `npm install`
5. `npm run migrate` — **atenção: apaga e recria todas as tabelas**.
6. `npm run dev` e acessar `http://localhost:3000`.

### Contas criadas pela migration

| Papel | E-mail | Senha |
|---|---|---|
| Administrador | `admin@studymatch.com` | `admin123` |
| Estudante | `ana@studymatch.com` | `aluno123` |

---

## 4. Gerenciamento de rotas

O projeto usa o **App Router** (`app/`), com rotas definidas por pastas e arquivos `page.js`. `layout.js` na raiz envolve todas as páginas. Não existem `route.js` (API), `middleware.js`, `error.js`, `loading.js`, `not-found.js` customizado nem grupos de rota `(...)`.

### Rotas dinâmicas

Segmentos entre colchetes capturam valores da URL e chegam à página via `params` (uma **Promise**, por isso sempre com `await`). Não há `generateStaticParams()`: todas são renderizadas sob demanda, pois dependem de cookie de sessão e de dados mutáveis do MySQL.

| Segmento dinâmico | Exemplo de URL | Função |
|---|---|---|
| `groups/[id]` | `/groups/42` | Detalhe do grupo |
| `login/[role]` | `/login/aluno`, `/login/admin` | Login por papel (`aluno` ou `admin`; outro valor → 404) |
| `dashboard/[userId]` | `/dashboard/7` | Painel do estudante autenticado |
| `users/[id]` | `/users/7` | Perfil (próprio usuário ou admin) |
| `groups/disciplina/[id]` | `/groups/disciplina/3` | Catálogo filtrado por disciplina |
| `groups/busca/[termo]` | `/groups/busca/next` | Busca por nome/descrição |
| `groups/disciplina/[id]/busca/[termo]` | `/groups/disciplina/3/busca/sql` | Busca dentro da disciplina |
| `admin/disciplines/[id]` | `/admin/disciplines/5` | Edição de disciplina |
| `admin/groups/[id]` | `/admin/groups/9` | Detalhe administrativo do grupo |
| `admin/users/[id]` | `/admin/users/12` | Detalhe administrativo do usuário |
| `admin/requests/[id]` | `/admin/requests/30` | Detalhe da solicitação |

### Mapa de rotas

| Rota | Arquivo | Acesso | Tipo | Descrição |
|---|---|---|---|---|
| `/` | `app/page.js` | Público | Server | Tela inicial de escolha (aluno/admin). Redireciona usuário logado para o painel. |
| `/login` | `app/login/page.js` | Público | Server | Redireciona para `/` (a escolha fica na home). |
| `/login/[role]` | `app/login/[role]/page.js` | Público | Server + dynamic | Formulário de login por papel (`aluno` ou `admin`). Mantém `/login/aluno` e `/login/admin`. |
| `/register` | `app/register/page.js` | Público | Server | Cadastro público (sempre cria `STUDENT`). |
| `/dashboard` | `app/dashboard/page.js` | `STUDENT` | Server | Redireciona para `/dashboard/[userId]`. |
| `/dashboard/[userId]` | `app/dashboard/[userId]/page.js` | `STUDENT` (próprio) | Server + dynamic | Painel do aluno: grupos, solicitações e próximos encontros. |
| `/dashboard/profile` | `app/dashboard/profile/page.js` | Autenticado | Server | URL antiga: redireciona para `/users/[id]`. |
| `/users/[id]` | `app/users/[id]/page.js` | Autenticado (próprio ou admin) | Server + dynamic | Consulta e edição do perfil. |
| `/groups` | `app/groups/page.js` | Público | Server | Catálogo completo; URLs antigas com `?q=`/`?discipline=` são redirecionadas. |
| `/groups/disciplina/[id]` | `app/groups/disciplina/[id]/page.js` | Público | Server + dynamic | Catálogo filtrado por disciplina. |
| `/groups/busca/[termo]` | `app/groups/busca/[termo]/page.js` | Público | Server + dynamic | Busca por nome/descrição. |
| `/groups/disciplina/[id]/busca/[termo]` | `app/groups/disciplina/[id]/busca/[termo]/page.js` | Público | Server + dynamic | Busca dentro de uma disciplina. |
| `/groups/new` | `app/groups/new/page.js` | `ADMIN` | Server | Criação de grupo (somente administrador). |
| `/groups/[id]` | `app/groups/[id]/page.js` | Público (área interna restrita) | Server + dynamic | Detalhe do grupo, participantes e área interna. |
| `/admin` | `app/admin/page.js` | `ADMIN` | Server | Painel com contadores e atalhos. |
| `/admin/disciplines` | `app/admin/disciplines/page.js` | `ADMIN` | Server | Listagem e criação de disciplinas. |
| `/admin/disciplines/[id]` | `app/admin/disciplines/[id]/page.js` | `ADMIN` | Server + dynamic | Edição/exclusão de uma disciplina. |
| `/admin/groups` | `app/admin/groups/page.js` | `ADMIN` | Server | Listagem e exclusão de grupos. |
| `/admin/groups/[id]` | `app/admin/groups/[id]/page.js` | `ADMIN` | Server + dynamic | Detalhe administrativo do grupo (membros e solicitações). |
| `/admin/users` | `app/admin/users/page.js` | `ADMIN` | Server | Listagem e exclusão de usuários. |
| `/admin/users/[id]` | `app/admin/users/[id]/page.js` | `ADMIN` | Server + dynamic | Detalhe administrativo do usuário. |
| `/admin/requests` | `app/admin/requests/page.js` | `ADMIN` | Server | Aprovação/rejeição de solicitações. |
| `/admin/requests/[id]` | `app/admin/requests/[id]/page.js` | `ADMIN` | Server + dynamic | Detalhe da solicitação com ações de decisão. |

### Layout global

`app/layout.js` é um **Server Component assíncrono** que:

- importa `globals.css`;
- chama `getCurrentUser()` para montar a navegação condicional (visitante, aluno, admin);
- renderiza links (`next/link`), saudação, botão de logout (via Server Action) e rodapé;
- define `metadata` padrão (título/descrição).

### Parâmetros dinâmicos e query string

- **Params dinâmicos:** todas as rotas com `[param]` recebem `params` como Promise e fazem `await` (padrão do Next.js 16). Páginas com SEO também exportam `generateMetadata({ params })`.
- **Filtros por caminho (rotas dinâmicas):** `/groups/disciplina/[id]`, `/groups/busca/[termo]` e `/groups/disciplina/[id]/busca/[termo]`. O formulário do catálogo chama a Server Action `searchGroupsAction`, que monta e redireciona para a URL dinâmica correspondente.
- **Compatibilidade:** `/groups?q=...&discipline=...` continua funcionando e redireciona para a rota dinâmica equivalente.
- **Query string:** usada para feedback e compatibilidade:
  - `?ok=...` e `?error=...` — mensagens após redirecionamentos das actions;
  - `/login/[role]?error=...` — erros de autenticação.
- **Formulário de filtro:** processado no servidor, sem JavaScript obrigatório no cliente.
- **404:** páginas dinâmicas chamam `notFound()` quando o ID/termo é inválido ou o registro não existe (grupo, disciplina, usuário, solicitação, perfil ou papel de login).
- **Redirecionamentos:** `redirect()` é usado em guards, em URLs antigas (`/dashboard`, `/dashboard/profile`) e após login/logout e mutações.

### Proteção de rotas

A proteção é feita **no servidor, dentro de cada página/action** (não há middleware):

| Guard | Local | Comportamento |
|---|---|---|
| `requireUser()` | `lib/auth.js` | Sem sessão → `/login` |
| `requireAdmin()` | `lib/auth.js` | Sem sessão → `/login`; papel diferente de `ADMIN` → `/dashboard/{id}` |
| `requireStudent()` | `lib/auth.js` | Sem sessão → `/login`; `ADMIN` → `/admin` |

Páginas públicas (`/`, `/groups`, `/groups/[id]`, filtros de grupos, login e cadastro) não usam guard, mas ajustam a UI conforme o usuário atual. `/dashboard/[userId]` exige que o ID seja do próprio estudante; `/users/[id]` libera o próprio perfil ou um administrador.

---

## 5. Server Actions

Todas as mutações passam por **Server Actions** em `app/actions/`, com a diretiva `"use server"` no topo de cada arquivo. As páginas importam as actions e as passam para o componente `<Form action={...}>`.

### Catálogo de actions

#### `app/actions/authActions.js`

| Action | O que faz | Validações / efeitos |
|---|---|---|
| `registerAction` | Cria usuário `STUDENT` e já abre sessão | Nome/e-mail/senha obrigatórios; senha ≥ 6; e-mail único; redireciona para `/dashboard/{id}` |
| `loginAction` | Autentica por e-mail/senha | Compara hash SHA-256; modo `admin` exige papel `ADMIN`; cria sessão e redireciona por papel |
| `logoutAction` | Remove sessão do banco e cookie | Redireciona para `/` |
| `updateProfileAction` | Atualiza nome, instituição, curso, bio e interesses | Exige usuário logado; nome obrigatório; redireciona para `/users/{id}` |

#### `app/actions/adminActions.js`

| Action | O que faz | Observações |
|---|---|---|
| `createDisciplineAction` | Cria disciplina | Exige admin; nome e código obrigatórios; trata código duplicado |
| `updateDisciplineAction` | Atualiza disciplina | Exige admin; valida ID/nome/código; redireciona de volta ao detalhe |
| `deleteDisciplineAction` | Exclui disciplina | Falha (com mensagem no detalhe) se houver grupos vinculados (`ON DELETE RESTRICT`) |
| `deleteGroupAction` | Exclui grupo | Exige admin; cascata remove vínculos |
| `deleteUserAction` | Exclui usuário | Exige admin; impede autoexclusão; limpa sessões explicitamente |

#### `app/actions/groupActions.js`

| Action | O que faz | Regras aplicadas |
|---|---|---|
| `createGroupAction` | Cria grupo de estudo | **Somente admin**; valida disciplina, modalidade (`ONLINE`/`PRESENCIAL`) e capacidade (2–100); admin não é matriculado |
| `requestJoinAction` | Cria solicitação `PENDENTE` | Exige login; admin não pode solicitar; impede duplicidade; bloqueia se já é membro ou grupo lotado |
| `decideRequestAction` | Aprova ou rejeita solicitação | Exige admin; só decide `PENDENTE`; rejeita solicitações de admin; ao aprovar, insere em `group_members` e revalida capacidade; aceita `next` para voltar ao detalhe |
| `searchGroupsAction` | Monta a URL dinâmica de filtro e redireciona | Recebe `q` e `discipline` do formulário; gera `/groups/disciplina/[id]`, `/groups/busca/[termo]` ou a rota combinada |

#### `app/actions/contentActions.js`

Todas usam `assertGroupAccess(groupId)`: exige login e permite apenas **membro aprovado** ou **admin (moderação)**.

| Action | O que faz |
|---|---|
| `createPostAction` | Cria publicação no grupo |
| `deletePostAction` | Exclui publicação (autor ou admin) |
| `createCommentAction` | Comenta em publicação existente do grupo |
| `deleteCommentAction` | Exclui comentário (autor ou admin) |
| `createMaterialAction` | Compartilha material (título + URL + descrição) |
| `deleteMaterialAction` | Remove material (autor ou admin) |
| `createSessionAction` | Agenda encontro (data, hora, modalidade, local) |
| `deleteSessionAction` | Remove encontro (criador ou admin) |

### Padrão de implementação das actions

1. `"use server"` no arquivo.
2. `await` do `formData` enviado pelo `<form>`.
3. Normalização com `String(...).trim()` e `Number(...)`.
4. Guard de permissão (`requireAdmin`, `getCurrentUser` ou `assertGroupAccess`).
5. Validação no servidor (nunca apenas no HTML).
6. Query parametrizada (`?`) via `lib/db.js`.
7. `revalidatePath(...)` em ações administrativas/conteúdo e/ou `redirect(...)` com `?ok=` / `?error=`.

> **Importante:** as actions são o único canal de escrita. Não há endpoints HTTP próprios (`app/api`) nem chamadas `fetch` do cliente para o banco.

---

## 6. Gerenciamento de estado

O projeto adota uma abordagem **server-first**, sem biblioteca global de estado no cliente.

| Tipo de estado | Onde vive | Como é gerenciado |
|---|---|---|
| Sessão/autenticação | Banco (`sessions`) + cookie `studymatch_session` | `lib/auth.js`: cria, consulta, invalida e destrói a sessão |
| Dados de negócio | MySQL | Consultados diretamente em Server Components com `query()` |
| Filtros de listagem | Segmentos dinâmicos da URL (`params`) | `searchGroupsAction` redireciona para `/groups/disciplina/[id]`, `/groups/busca/[termo]` ou a rota combinada |
| Mensagens de sucesso/erro | URL (`?ok`, `?error`) | Actions redirecionam; páginas leem `searchParams` |
| Estado de envio de formulário | React (`useFormStatus`) | `app/components/Form.js` adiciona classe `is-loading` ao `<html>` |
| Confirmação de exclusão | Cliente | `confirmMessage` → `window.confirm` antes do submit |
| Cache/revalidação | Next.js | `revalidatePath` após mutações de admin/conteúdo |

### Sessão

- Cookie: `studymatch_session`
- Flags: `httpOnly: true`, `sameSite: "lax"`, `path: "/"`, expiração de **7 dias**
- Token: 32 bytes aleatórios (`crypto.randomBytes(32).toString("hex")`)
- **Sessão única:** `createSession()` apaga todas as sessões anteriores do usuário antes de inserir a nova
- Consulta: `JOIN sessions + users` com `expires_at > NOW()`
- Logout: apaga a linha da sessão e o cookie

### Ausência de estado global no cliente

- Nenhum Context Provider, Redux, Zustand, Jotai, SWR ou React Query.
- O único Client Component é `Form.js`, usado para pending state e confirmação.
- Toda a navegação e leitura de dados ocorre no servidor a cada requisição/renderização.

---

## 7. Banco de dados

### Tecnologia e conexão

- **MySQL** acessado por `serverless-mysql` em `lib/db.js`.
- Variáveis: `HOST`, `DATABASE`, `DBUSERNAME`, `DBPASSWORD`, `DBPORT`, `DB_SSL`.
- `manageConns: false` — evita que o gerenciamento automático feche uma conexão usada por outra consulta durante renderização concorrente do App Router.
- As consultas são **serializadas em fila** (`queue = queue.then(...)`) porque o módulo mantém uma única conexão por instância.
- O resultado passa por `JSON.parse(JSON.stringify(result))` para normalizar tipos (ex.: `Date`, `Buffer`).
- SSL opcional: quando `DB_SSL=true`, usa `TLSv1.2` com `rejectUnauthorized: true`.
- Todas as queries usam **placeholders `?`** (proteção contra SQL injection).

### Modelo de dados (10 tabelas)

```
users ──< sessions
users ──< study_groups (creator_id)
users ──< membership_requests (user_id, decided_by)
users ──< group_members
users ──< posts ──< comments
users ──< study_materials
users ──< study_sessions (created_by)

disciplines ──< study_groups ──< membership_requests
                            ├──< group_members
                            ├──< posts ──< comments
                            ├──< study_materials
                            └──< study_sessions
```

| Tabela | Campos principais | Chaves/restrições |
|---|---|---|
| `users` | `id`, `name`, `email`, `password_hash`, `role`, `institution`, `course`, `bio`, `interests`, `created_at` | PK `id`; `email` único; `role` ENUM(`STUDENT`,`ADMIN`) |
| `sessions` | `token`, `user_id`, `expires_at`, `created_at` | PK `token`; FK `user_id` → `users` (`ON DELETE CASCADE`) |
| `disciplines` | `id`, `name`, `code`, `description`, `course`, `created_at` | PK `id`; `code` único |
| `study_groups` | `id`, `name`, `description`, `objective`, `max_members`, `modality`, `location`, `schedule_pref`, `discipline_id`, `creator_id`, `created_at` | FKs: disciplina (`RESTRICT`), criador (`CASCADE`); `modality` ENUM(`PRESENCIAL`,`ONLINE`) |
| `membership_requests` | `id`, `group_id`, `user_id`, `status`, `requested_at`, `decided_at`, `decided_by` | Único (`group_id`,`user_id`); status ENUM(`PENDENTE`,`APROVADA`,`REJEITADA`); `decided_by` → `users` (`SET NULL`) |
| `group_members` | `id`, `group_id`, `user_id`, `joined_at` | Único (`group_id`,`user_id`); ambas FKs `CASCADE` |
| `posts` | `id`, `group_id`, `user_id`, `content`, `created_at` | FKs `CASCADE` |
| `comments` | `id`, `post_id`, `user_id`, `content`, `created_at` | FK `post_id` → `posts` (`CASCADE`); FK `user_id` (`CASCADE`) |
| `study_materials` | `id`, `group_id`, `user_id`, `title`, `url`, `description`, `created_at` | FKs `CASCADE`; material é apenas link (não há upload) |
| `study_sessions` | `id`, `group_id`, `title`, `description`, `session_date`, `session_time`, `modality`, `location`, `created_by`, `created_at` | FKs `CASCADE`; modalidade ENUM |

Todas as tabelas usam `ENGINE=InnoDB` e `CHARSET=utf8mb4`.

> Para o **diagrama ER completo** (Mermaid/crow's foot), dicionário de dados por coluna, cardinalidades e regras de integridade, consulte [`DIAGRAMA-BANCO.md`](./DIAGRAMA-BANCO.md).

### Migration (`scripts/migration-db.js`)

- Carrega `.env.local` com `dotenv`.
- Desativa `FOREIGN_KEY_CHECKS`, **dropa** as 10 tabelas e reativa.
- Cria o schema completo e insere dados de exemplo: 2 usuários, 3 disciplinas, 2 grupos, 2 participações e 2 solicitações aprovadas.
- Senhas de seed são hasheadas com SHA-256.
- É **destrutiva**: qualquer dado existente é perdido ao rodar `npm run migrate`.

---

## 8. Autenticação, autorização e segurança

### Autenticação

- Cadastro público cria somente `STUDENT`.
- Login valida e-mail + hash SHA-256 da senha.
- O formulário de login de admin exige papel `ADMIN`; o de aluno aceita qualquer conta e redireciona conforme o papel.
- Sessão persistida em banco e vinculada ao cookie; expira em 7 dias.
- Apenas uma sessão ativa por usuário.

### Autorização

- Guards no servidor: `requireUser`, `requireAdmin`, `requireStudent`.
- Ações sensíveis repetem a checagem (defesa em profundidade), mesmo que a página já tenha guard.
- Admin tem acesso de **moderação** ao conteúdo dos grupos, mas **não** é contado como membro/estudante.
- Contagens de participantes, listas e solicitações filtram `u.role = 'STUDENT'`.

### Pontos de atenção de segurança

| Ponto | Situação atual | Recomendação |
|---|---|---|
| Hash de senha | SHA-256 sem salt | Migrar para `bcrypt`/`argon2` |
| Cookie | `httpOnly` + `sameSite=lax`, sem `secure` | Adicionar `secure: true` em produção |
| CSRF | Não há token explícito; depende das proteções de Server Actions do Next | Avaliar necessidade conforme deploy |
| Rate limiting | Ausente | Proteger login/cadastro contra força bruta |
| Validação | Boa no servidor, mas sem schema (Zod etc.) | Padronizar validação |
| Autorização de URL | Feita em cada página/action | Manter consistência ao criar novas rotas |

---

## 9. Regras de negócio implementadas

- Grupos são **criados apenas por administradores**; estudantes solicitam participação.
- Administradores **não** aparecem como participantes, não solicitam entrada e não são contados em capacidade.
- Participação exige **solicitação + aprovação** de um administrador (o criador do grupo não aprova).
- Não pode haver duas solicitações para o mesmo grupo/usuário (restrição única + verificação na action).
- Solicitações já avaliadas não podem ser decididas novamente; histórico é preservado (`decided_at`, `decided_by`, status).
- Capacidade máxima do grupo é validada na solicitação e novamente na aprovação.
- Área interna (discussões, comentários, materiais, encontros) é restrita a membros aprovados; admin acessa para moderação.
- Autor ou admin pode excluir publicações, comentários, materiais e encontros.
- Exclusão de disciplina é bloqueada se existirem grupos vinculados.
- Administrador não pode excluir a própria conta.
- Cadastro público sempre cria papel `STUDENT`; admin inicial vem da migration.

---

## 10. Scripts operacionais

### `scripts/migration-db.js`

- Cria schema + seed.
- **Destrutivo** (DROP TABLE).
- Não usa transação; em caso de falha no meio, o banco pode ficar parcialmente criado.

### `scripts/cleanup-admin-memberships.js`

- Remove registros de usuários `ADMIN` de `group_members` e `membership_requests`.
- Útil após a regra que impede admin de ser participante.
- Executar com `npm run cleanup:admin-memberships`.

---

## 11. Interface e estilização

- CSS único em `app/globals.css` (~48 linhas de classes próprias).
- Classes principais: `.container`, `.nav`, `.nav-inner`, `.nav-links`, `.brand`, `.stack`, `.grid`, `.split`, `.row`, `.card`, `.table-wrap`, `.btn` (+ `secondary`, `danger`, `small`), `.badge` (+ `ok`, `warn`, `bad`), `.success`, `.error`, `.muted`, `.meta`, `.section-title`, `.info`, `.footer`.
- Muito estilo inline nas páginas (largura, margens, cores pontuais).
- Sem biblioteca de componentes, ícones externos ou Tailwind; ícones de exclusão são SVGs inline.
- Tema visual claro com destaque em verde/teal.
- Componente `Form` centraliza `useFormStatus` e `window.confirm` para ações destrutivas.

---

## 12. Estrutura de arquivos

```
StudyMatch/
├── app/
│   ├── actions/                 # Server Actions
│   │   ├── authActions.js
│   │   ├── adminActions.js
│   │   ├── groupActions.js
│   │   └── contentActions.js
│   ├── components/
│   │   └── Form.js              # único Client Component
│   ├── admin/
│   │   ├── page.js
│   │   ├── disciplines/page.js
│   │   ├── groups/page.js
│   │   ├── users/page.js
│   │   └── requests/page.js
│   ├── dashboard/
│   │   ├── page.js
│   │   └── profile/page.js
│   ├── groups/
│   │   ├── page.js
│   │   ├── new/page.js
│   │   └── [id]/page.js
│   ├── login/
│   │   ├── page.js
│   │   ├── aluno/page.js
│   │   └── admin/page.js
│   ├── register/page.js
│   ├── layout.js
│   ├── page.js
│   └── globals.css
├── lib/
│   ├── db.js                    # conexão e fila de queries
│   ├── auth.js                  # hash, sessão e guards
│   └── format.js                # formatação de datas pt-BR
├── scripts/
│   ├── migration-db.js
│   └── cleanup-admin-memberships.js
├── .env.local.example
├── jsconfig.json
├── next.config.js
├── package.json
└── README.md
```

---

## 13. Limitações e possíveis evoluções

| Área | Limitação atual | Sugestão |
|---|---|---|
| Senhas | SHA-256 sem salt | `bcrypt` ou `argon2` |
| Testes | Nenhum teste automatizado | Adicionar testes de actions e regras de negócio |
| Qualidade | Sem ESLint/Prettier/TypeScript | Configurar lint, formatação e tipos |
| Banco | Migration destrutiva e sem transação | Migrations incrementais + transações |
| Paginação | Listagens sem paginação (`/groups`, admin) | Adicionar `LIMIT/OFFSET` e paginação |
| Grupos | Sem edição de grupo, saída de membro ou remoção de membro pelo admin | Implementar fluxo de gestão de membros |
| Materiais | Apenas links externos | Upload de arquivos (storage) se necessário |
| Sessão | Sem `secure` no cookie e sem revogação em massa | Ajustar flags por ambiente e política de sessão |
| Observabilidade | Sem logs estruturados ou métricas | Adicionar logging/monitoramento |
| UX | Mensagens via query string e estilos inline | Componentizar UI e usar feedback mais rico |
| API | Sem API pública | Criar Route Handlers se houver integração externa |

---

## 14. Resumo executivo

O StudyMatch é uma aplicação **Next.js App Router** enxuta e **server-first**. A organização é clara:

- **Rotas** por pastas em `app/`, com segmentos dinâmicos (`[id]`, `[role]`, `[termo]`, `[userId]`) e guards de acesso no servidor.
- **Mutações** centralizadas em Server Actions, com validação e autorização no backend.
- **Estado** mínimo no cliente: sessão em cookie/banco, filtros e feedback na URL, pending state no `Form`.
- **Persistência** em MySQL com schema relacional consistente e integridade referencial.
- **Regras de negócio** bem definidas, especialmente a separação entre administradores (gestão/moderação) e estudantes (participação).

Os principais déficits são **segurança de senhas**, **ausência de testes/lint**, **migration destrutiva** e **falta de paginação/gestão avançada de membros** — bons próximos passos para evolução do projeto.
