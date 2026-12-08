# StudyMatch — Diagrama de Entidade e Relacionamento (ERD)

> Documento gerado a partir do schema real do banco MySQL `studymatch`
> (conferido via `information_schema` em 08/12/2026).
> Engine: **InnoDB** · Charset: **utf8mb4** · 10 tabelas · 16 chaves estrangeiras.

## 1. Visão geral

O banco está organizado em cinco grupos:

| Grupo | Tabelas |
|---|---|
| Identidade e acesso | `users`, `sessions` |
| Catálogo acadêmico | `disciplines` |
| Grupos de estudo | `study_groups`, `group_members`, `membership_requests` |
| Conteúdo do grupo | `posts`, `comments`, `study_materials`, `study_sessions` |

Convenções do diagrama:

- **PK** = chave primária, **FK** = chave estrangeira, **UK** = chave única.
- A notação é **pé de galinha (crow's foot)**: `||` = exatamente um, `|o` = zero ou um, `o{` = zero ou muitos.
- Todos os relacionamentos usam `ON UPDATE RESTRICT` (padrão do InnoDB); o comportamento de `ON DELETE` está indicado na seção 3.

## 2. Diagrama ER completo

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "possui"
    USERS ||--o{ STUDY_GROUPS : "cria"
    DISCIPLINES ||--o{ STUDY_GROUPS : "classifica"
    USERS ||--o{ GROUP_MEMBERS : "participa"
    STUDY_GROUPS ||--o{ GROUP_MEMBERS : "tem"
    USERS ||--o{ MEMBERSHIP_REQUESTS : "solicita"
    STUDY_GROUPS ||--o{ MEMBERSHIP_REQUESTS : "recebe"
    USERS |o--o{ MEMBERSHIP_REQUESTS : "decide"
    STUDY_GROUPS ||--o{ POSTS : "contem"
    USERS ||--o{ POSTS : "publica"
    POSTS ||--o{ COMMENTS : "recebe"
    USERS ||--o{ COMMENTS : "escreve"
    STUDY_GROUPS ||--o{ STUDY_MATERIALS : "possui"
    USERS ||--o{ STUDY_MATERIALS : "compartilha"
    STUDY_GROUPS ||--o{ STUDY_SESSIONS : "agenda"
    USERS ||--o{ STUDY_SESSIONS : "cria"

    USERS {
        INT id PK
        VARCHAR name
        VARCHAR email UK
        VARCHAR password_hash
        ENUM role "STUDENT ou ADMIN"
        VARCHAR institution
        VARCHAR course
        TEXT bio
        VARCHAR interests
        DATETIME created_at
    }

    SESSIONS {
        VARCHAR token PK
        INT user_id FK
        DATETIME expires_at
        DATETIME created_at
    }

    DISCIPLINES {
        INT id PK
        VARCHAR name
        VARCHAR code UK
        TEXT description
        VARCHAR course
        DATETIME created_at
    }

    STUDY_GROUPS {
        INT id PK
        VARCHAR name
        TEXT description
        VARCHAR objective
        INT max_members
        ENUM modality "PRESENCIAL ou ONLINE"
        VARCHAR location
        VARCHAR schedule_pref
        INT discipline_id FK
        INT creator_id FK
        DATETIME created_at
    }

    MEMBERSHIP_REQUESTS {
        INT id PK
        INT group_id FK
        INT user_id FK
        ENUM status "PENDENTE, APROVADA ou REJEITADA"
        DATETIME requested_at
        DATETIME decided_at
        INT decided_by FK
    }

    GROUP_MEMBERS {
        INT id PK
        INT group_id FK
        INT user_id FK
        DATETIME joined_at
    }

    POSTS {
        INT id PK
        INT group_id FK
        INT user_id FK
        TEXT content
        DATETIME created_at
    }

    COMMENTS {
        INT id PK
        INT post_id FK
        INT user_id FK
        TEXT content
        DATETIME created_at
    }

    STUDY_MATERIALS {
        INT id PK
        INT group_id FK
        INT user_id FK
        VARCHAR title
        VARCHAR url
        TEXT description
        DATETIME created_at
    }

    STUDY_SESSIONS {
        INT id PK
        INT group_id FK
        VARCHAR title
        TEXT description
        DATE session_date
        TIME session_time
        ENUM modality "PRESENCIAL ou ONLINE"
        VARCHAR location
        INT created_by FK
        DATETIME created_at
    }
```

## 3. Relacionamentos e cardinalidades

| # | Relacionamento | Cardinalidade | Chave estrangeira | ON DELETE |
|---|---|---|---|---|
| 1 | `users` → `sessions` | 1 : N | `sessions.user_id` → `users.id` | `CASCADE` |
| 2 | `users` → `study_groups` (criador) | 1 : N | `study_groups.creator_id` → `users.id` | `CASCADE` |
| 3 | `disciplines` → `study_groups` | 1 : N | `study_groups.discipline_id` → `disciplines.id` | `RESTRICT` |
| 4 | `users` → `group_members` | 1 : N | `group_members.user_id` → `users.id` | `CASCADE` |
| 5 | `study_groups` → `group_members` | 1 : N | `group_members.group_id` → `study_groups.id` | `CASCADE` |
| 6 | `users` → `membership_requests` (solicitante) | 1 : N | `membership_requests.user_id` → `users.id` | `CASCADE` |
| 7 | `study_groups` → `membership_requests` | 1 : N | `membership_requests.group_id` → `study_groups.id` | `CASCADE` |
| 8 | `users` → `membership_requests` (decisor) | 0..1 : N | `membership_requests.decided_by` → `users.id` | `SET NULL` |
| 9 | `study_groups` → `posts` | 1 : N | `posts.group_id` → `study_groups.id` | `CASCADE` |
| 10 | `users` → `posts` | 1 : N | `posts.user_id` → `users.id` | `CASCADE` |
| 11 | `posts` → `comments` | 1 : N | `comments.post_id` → `posts.id` | `CASCADE` |
| 12 | `users` → `comments` | 1 : N | `comments.user_id` → `users.id` | `CASCADE` |
| 13 | `study_groups` → `study_materials` | 1 : N | `study_materials.group_id` → `study_groups.id` | `CASCADE` |
| 14 | `users` → `study_materials` | 1 : N | `study_materials.user_id` → `users.id` | `CASCADE` |
| 15 | `study_groups` → `study_sessions` | 1 : N | `study_sessions.group_id` → `study_groups.id` | `CASCADE` |
| 16 | `users` → `study_sessions` (criador) | 1 : N | `study_sessions.created_by` → `users.id` | `CASCADE` |

### Relacionamento N:N

A participação de estudantes em grupos é um **N:N resolvido por `group_members`**:

- um usuário pode participar de vários grupos;
- um grupo pode ter vários usuários;
- a unicidade é garantida pelo índice `uniq_member (group_id, user_id)`.

As solicitações também são únicas por par grupo/usuário: `uniq_request (group_id, user_id)`.

## 4. Dicionário de dados

### 4.1 `users`

| Coluna | Tipo | Nulo | Chave | Padrão | Descrição |
|---|---|---|---|---|---|
| `id` | `INT` | Não | PK, auto_increment | — | Identificador do usuário |
| `name` | `VARCHAR(120)` | Não | — | — | Nome completo |
| `email` | `VARCHAR(120)` | Não | UK | — | E-mail de login (único) |
| `password_hash` | `VARCHAR(255)` | Não | — | — | Hash SHA-256 da senha |
| `role` | `ENUM('STUDENT','ADMIN')` | Não | — | `STUDENT` | Papel do usuário |
| `institution` | `VARCHAR(150)` | Sim | — | `NULL` | Instituição de ensino |
| `course` | `VARCHAR(150)` | Sim | — | `NULL` | Curso |
| `bio` | `TEXT` | Sim | — | `NULL` | Biografia |
| `interests` | `VARCHAR(255)` | Sim | — | `NULL` | Disciplinas de interesse |
| `created_at` | `DATETIME` | Não | — | `CURRENT_TIMESTAMP` | Data de cadastro |

### 4.2 `sessions`

| Coluna | Tipo | Nulo | Chave | Padrão | Descrição |
|---|---|---|---|---|---|
| `token` | `VARCHAR(64)` | Não | PK | — | Token hexadecimal da sessão |
| `user_id` | `INT` | Não | FK → `users.id` | — | Usuário autenticado |
| `expires_at` | `DATETIME` | Não | — | — | Expiração da sessão |
| `created_at` | `DATETIME` | Não | — | `CURRENT_TIMESTAMP` | Criação da sessão |

> O schema permite várias sessões por usuário; a regra de **sessão única** é aplicada na aplicação (`createSession()` apaga as anteriores).

### 4.3 `disciplines`

| Coluna | Tipo | Nulo | Chave | Padrão | Descrição |
|---|---|---|---|---|---|
| `id` | `INT` | Não | PK, auto_increment | — | Identificador da disciplina |
| `name` | `VARCHAR(120)` | Não | — | — | Nome da disciplina |
| `code` | `VARCHAR(40)` | Não | UK | — | Código único (ex.: `PWEB101`) |
| `description` | `TEXT` | Sim | — | `NULL` | Descrição |
| `course` | `VARCHAR(150)` | Sim | — | `NULL` | Curso associado |
| `created_at` | `DATETIME` | Não | — | `CURRENT_TIMESTAMP` | Data de cadastro |

### 4.4 `study_groups`

| Coluna | Tipo | Nulo | Chave | Padrão | Descrição |
|---|---|---|---|---|---|
| `id` | `INT` | Não | PK, auto_increment | — | Identificador do grupo |
| `name` | `VARCHAR(150)` | Não | — | — | Nome do grupo |
| `description` | `TEXT` | Não | — | — | Descrição |
| `objective` | `VARCHAR(255)` | Sim | — | `NULL` | Objetivo de aprendizagem |
| `max_members` | `INT` | Não | — | `10` | Capacidade máxima |
| `modality` | `ENUM('PRESENCIAL','ONLINE')` | Não | — | — | Modalidade |
| `location` | `VARCHAR(200)` | Sim | — | `NULL` | Local ou link |
| `schedule_pref` | `VARCHAR(200)` | Sim | — | `NULL` | Horários preferidos |
| `discipline_id` | `INT` | Não | FK → `disciplines.id` | — | Disciplina do grupo |
| `creator_id` | `INT` | Não | FK → `users.id` | — | Administrador criador |
| `created_at` | `DATETIME` | Não | — | `CURRENT_TIMESTAMP` | Data de criação |

### 4.5 `membership_requests`

| Coluna | Tipo | Nulo | Chave | Padrão | Descrição |
|---|---|---|---|---|---|
| `id` | `INT` | Não | PK, auto_increment | — | Identificador da solicitação |
| `group_id` | `INT` | Não | FK → `study_groups.id` | — | Grupo solicitado |
| `user_id` | `INT` | Não | FK → `users.id` | — | Estudante solicitante |
| `status` | `ENUM('PENDENTE','APROVADA','REJEITADA')` | Não | — | `PENDENTE` | Situação |
| `requested_at` | `DATETIME` | Não | — | `CURRENT_TIMESTAMP` | Data da solicitação |
| `decided_at` | `DATETIME` | Sim | — | `NULL` | Data da decisão |
| `decided_by` | `INT` | Sim | FK → `users.id` | `NULL` | Administrador que decidiu |

> Restrição única: `uniq_request (group_id, user_id)` — impede solicitação duplicada.

### 4.6 `group_members`

| Coluna | Tipo | Nulo | Chave | Padrão | Descrição |
|---|---|---|---|---|---|
| `id` | `INT` | Não | PK, auto_increment | — | Identificador da participação |
| `group_id` | `INT` | Não | FK → `study_groups.id` | — | Grupo |
| `user_id` | `INT` | Não | FK → `users.id` | — | Estudante membro |
| `joined_at` | `DATETIME` | Não | — | `CURRENT_TIMESTAMP` | Data de entrada |

> Restrição única: `uniq_member (group_id, user_id)` — impede participação duplicada.

### 4.7 `posts`

| Coluna | Tipo | Nulo | Chave | Padrão | Descrição |
|---|---|---|---|---|---|
| `id` | `INT` | Não | PK, auto_increment | — | Identificador da publicação |
| `group_id` | `INT` | Não | FK → `study_groups.id` | — | Grupo da publicação |
| `user_id` | `INT` | Não | FK → `users.id` | — | Autor |
| `content` | `TEXT` | Não | — | — | Conteúdo |
| `created_at` | `DATETIME` | Não | — | `CURRENT_TIMESTAMP` | Data da publicação |

### 4.8 `comments`

| Coluna | Tipo | Nulo | Chave | Padrão | Descrição |
|---|---|---|---|---|---|
| `id` | `INT` | Não | PK, auto_increment | — | Identificador do comentário |
| `post_id` | `INT` | Não | FK → `posts.id` | — | Publicação comentada |
| `user_id` | `INT` | Não | FK → `users.id` | — | Autor do comentário |
| `content` | `TEXT` | Não | — | — | Conteúdo |
| `created_at` | `DATETIME` | Não | — | `CURRENT_TIMESTAMP` | Data do comentário |

### 4.9 `study_materials`

| Coluna | Tipo | Nulo | Chave | Padrão | Descrição |
|---|---|---|---|---|---|
| `id` | `INT` | Não | PK, auto_increment | — | Identificador do material |
| `group_id` | `INT` | Não | FK → `study_groups.id` | — | Grupo |
| `user_id` | `INT` | Não | FK → `users.id` | — | Quem compartilhou |
| `title` | `VARCHAR(200)` | Não | — | — | Título |
| `url` | `VARCHAR(500)` | Não | — | — | Link externo |
| `description` | `TEXT` | Sim | — | `NULL` | Descrição |
| `created_at` | `DATETIME` | Não | — | `CURRENT_TIMESTAMP` | Data de compartilhamento |

### 4.10 `study_sessions`

| Coluna | Tipo | Nulo | Chave | Padrão | Descrição |
|---|---|---|---|---|---|
| `id` | `INT` | Não | PK, auto_increment | — | Identificador do encontro |
| `group_id` | `INT` | Não | FK → `study_groups.id` | — | Grupo |
| `title` | `VARCHAR(200)` | Não | — | — | Título do encontro |
| `description` | `TEXT` | Sim | — | `NULL` | Descrição |
| `session_date` | `DATE` | Não | — | — | Data |
| `session_time` | `TIME` | Não | — | — | Horário |
| `modality` | `ENUM('PRESENCIAL','ONLINE')` | Não | — | — | Modalidade |
| `location` | `VARCHAR(255)` | Sim | — | `NULL` | Local ou link |
| `created_by` | `INT` | Não | FK → `users.id` | — | Quem agendou |
| `created_at` | `DATETIME` | Não | — | `CURRENT_TIMESTAMP` | Data de criação |

## 5. Regras de integridade e negócio

| Regra | Onde é garantida |
|---|---|
| E-mail único por usuário | `users.email` (UNIQUE) |
| Código único de disciplina | `disciplines.code` (UNIQUE) |
| Uma solicitação por usuário/grupo | `membership_requests.uniq_request` (UNIQUE composto) |
| Uma participação por usuário/grupo | `group_members.uniq_member` (UNIQUE composto) |
| Toda solicitação/participação pertence a um usuário e a um grupo | FKs `NOT NULL` |
| Capacidade máxima do grupo | Validada na aplicação (`study_groups.max_members`); não há constraint de contagem no banco |
| Administrador não participa como estudante | Validada nas actions (`requestJoinAction`/`decideRequestAction`); o schema não restringe `role` em `group_members` |
| Decisor da solicitação pode ser nulo (histórico) | `membership_requests.decided_by` aceita `NULL` com `ON DELETE SET NULL` |
| Exclusão de disciplina com grupos é bloqueada | FK com `ON DELETE RESTRICT` |
| Exclusão de usuário/grupo remove dados dependentes | FKs com `ON DELETE CASCADE` |
| Histórico de solicitações preservado | `status`, `requested_at`, `decided_at`, `decided_by` |

## 6. Índices

Além das chaves primárias, o schema possui:

| Tabela | Índice | Colunas | Único |
|---|---|---|---|
| `users` | `email` | `email` | Sim |
| `disciplines` | `code` | `code` | Sim |
| `group_members` | `uniq_member` | `group_id`, `user_id` | Sim |
| `group_members` | `fk_member_user` | `user_id` | Não |
| `membership_requests` | `uniq_request` | `group_id`, `user_id` | Sim |
| `membership_requests` | `fk_req_user` | `user_id` | Não |
| `membership_requests` | `fk_req_admin` | `decided_by` | Não |
| `posts` | `fk_post_group` | `group_id` | Não |
| `posts` | `fk_post_user` | `user_id` | Não |
| `comments` | `fk_comment_post` | `post_id` | Não |
| `comments` | `fk_comment_user` | `user_id` | Não |
| `study_materials` | `fk_mat_group` | `group_id` | Não |
| `study_materials` | `fk_mat_user` | `user_id` | Não |
| `study_sessions` | `fk_session_group` | `group_id` | Não |
| `study_sessions` | `fk_session_user` | `created_by` | Não |
| `sessions` | `fk_sessions_user` | `user_id` | Não |
| `study_groups` | `fk_groups_discipline` | `discipline_id` | Não |
| `study_groups` | `fk_groups_creator` | `creator_id` | Não |

## 7. Como visualizar

- **GitHub/GitLab**: o bloco `mermaid` é renderizado automaticamente na pré-visualização do Markdown.
- **VS Code**: use a extensão *Markdown Preview Mermaid Support*.
- **Online**: copie o conteúdo do bloco para <https://mermaid.live>.
- **DBeaver/MySQL Workbench**: o diagrama pode ser recriado a partir das FKs listadas na seção 3; o schema de origem está em `scripts/migration-db.js`.
