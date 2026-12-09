# StudyMatch

AplicaÃ§Ã£o web para conectar estudantes, organizar grupos de estudo e apoiar colaboraÃ§Ã£o acadÃªmica (publicaÃ§Ãµes, comentÃ¡rios, materiais e encontros).

## Funcionalidades

- Cadastro e login com sessÃ£o por cookie
- Perfis de estudante e painel administrativo
- Cadastro de disciplinas (admin)
- CriaÃ§Ã£o e gestÃ£o de grupos de estudo
- CatÃ¡logo pÃºblico com filtro por disciplina e busca
- SolicitaÃ§Ã£o de participaÃ§Ã£o com aprovaÃ§Ã£o/rejeiÃ§Ã£o pelo administrador
- Ãrea interna do grupo para membros aprovados (posts, comentÃ¡rios, materiais e encontros)

## Tecnologias

- Next.js (App Router) + React
- Server Actions para mutaÃ§Ãµes no servidor
- MySQL com `serverless-mysql`
- CSS global (`app/globals.css`)

## PrÃ©-requisitos

- Node.js 18+
- MySQL em execuÃ§Ã£o

## ConfiguraÃ§Ã£o

1. Crie o banco de dados:

```sql
CREATE DATABASE studymatch CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Crie um arquivo .env na raiz com base em .env.example (o Next.js também carrega .env.local, se você preferir):

```env
HOST=localhost
DATABASE=studymatch
DBUSERNAME=root
DBPASSWORD=sua_senha
DBPORT=3306
# DB_SSL=true
```

3. Instale as dependÃªncias:

```bash
npm install
```

4. Execute a migration (cria as tabelas e dados iniciais):

```bash
npm run migrate
```

5. Inicie o ambiente de desenvolvimento:

```bash
npm run dev
```

AplicaÃ§Ã£o disponÃ­vel em `http://localhost:3000`.

## Scripts

- `npm run dev` â€” inicia o servidor de desenvolvimento
- `npm run build` â€” gera build de produÃ§Ã£o
- `npm run start` â€” inicia o servidor de produÃ§Ã£o
- `npm run migrate` â€” recria o schema e insere dados iniciais
- `npm run cleanup:admin-memberships` â€” remove vÃ­nculos antigos de admin como membro

## Contas de teste (migration)

- **Administrador:** `admin@studymatch.com` / `admin123`
- **Estudante:** `ana@studymatch.com` / `aluno123`

## Estrutura do projeto

```text
app/
  actions/      # Server Actions
  admin/        # PÃ¡ginas administrativas
  components/   # Componentes compartilhados
  dashboard/    # Painel do estudante
  groups/       # CatÃ¡logo e pÃ¡ginas de grupo
  login/        # AutenticaÃ§Ã£o
  register/     # Cadastro
  users/        # Perfil
lib/            # Banco, autenticaÃ§Ã£o e utilitÃ¡rios
scripts/        # Migration e scripts de manutenÃ§Ã£o
```

## ObservaÃ§Ãµes

- O cadastro pÃºblico cria apenas usuÃ¡rios com papel `STUDENT`; o administrador inicial Ã© criado pela migration.
- A migration (`npm run migrate`) recria as tabelas e apaga dados existentes.
- Para produÃ§Ã£o, recomenda-se substituir o hash SHA-256 por um algoritmo prÃ³prio para senhas (ex.: bcrypt/argon2) e configurar variÃ¡veis de ambiente seguras.

