const path = require("path");
require("dotenv").config({ path: path.resolve(process.cwd(), ".env") });
require("dotenv").config({ path: path.resolve(process.cwd(), ".env.local"), override: true });
const mysql = require("serverless-mysql");

const sslEnabled = String(process.env.DB_SSL || "").toLowerCase() === "true";

const db = mysql({
  config: {
    host: process.env.HOST,
    database: process.env.DATABASE,
    user: process.env.DBUSERNAME,
    password: process.env.DBPASSWORD,
    port: process.env.DBPORT ? Number(process.env.DBPORT) : 3306,
    ...(sslEnabled ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } } : {}),
  },
});

async function q(sql) {
  try {
    const res = await db.query(sql);
    await db.end();
    return res;
  } catch (e) {
    await db.end();
    throw e;
  }
}

function hashPassword(password) {
  const crypto = require("crypto");
  return crypto.createHash("sha256").update(String(password)).digest("hex");
}

async function migrate() {
  await q("SET FOREIGN_KEY_CHECKS = 0");
  const tables = [
    "comments",
    "posts",
    "study_materials",
    "study_sessions",
    "group_members",
    "membership_requests",
    "study_groups",
    "disciplines",
    "sessions",
    "users",
  ];
  for (const t of tables) {
    await q(`DROP TABLE IF EXISTS ${t}`);
  }
  await q("SET FOREIGN_KEY_CHECKS = 1");

  await q(`
    CREATE TABLE users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(120) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('STUDENT','ADMIN') NOT NULL DEFAULT 'STUDENT',
      institution VARCHAR(150),
      course VARCHAR(150),
      bio TEXT,
      interests VARCHAR(255),
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await q(`
    CREATE TABLE sessions (
      token VARCHAR(64) PRIMARY KEY,
      user_id INT NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await q(`
    CREATE TABLE disciplines (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      code VARCHAR(40) NOT NULL UNIQUE,
      description TEXT,
      course VARCHAR(150),
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await q(`
    CREATE TABLE study_groups (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      description TEXT NOT NULL,
      objective VARCHAR(255),
      max_members INT NOT NULL DEFAULT 10,
      modality ENUM('PRESENCIAL','ONLINE') NOT NULL,
      location VARCHAR(200),
      schedule_pref VARCHAR(200),
      discipline_id INT NOT NULL,
      creator_id INT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_groups_discipline FOREIGN KEY (discipline_id) REFERENCES disciplines(id) ON DELETE RESTRICT,
      CONSTRAINT fk_groups_creator FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await q(`
    CREATE TABLE membership_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      group_id INT NOT NULL,
      user_id INT NOT NULL,
      status ENUM('PENDENTE','APROVADA','REJEITADA') NOT NULL DEFAULT 'PENDENTE',
      requested_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      decided_at DATETIME NULL,
      decided_by INT NULL,
      UNIQUE KEY uniq_request (group_id, user_id),
      CONSTRAINT fk_req_group FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE,
      CONSTRAINT fk_req_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_req_admin FOREIGN KEY (decided_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await q(`
    CREATE TABLE group_members (
      id INT AUTO_INCREMENT PRIMARY KEY,
      group_id INT NOT NULL,
      user_id INT NOT NULL,
      joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_member (group_id, user_id),
      CONSTRAINT fk_member_group FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE,
      CONSTRAINT fk_member_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await q(`
    CREATE TABLE posts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      group_id INT NOT NULL,
      user_id INT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_post_group FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE,
      CONSTRAINT fk_post_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await q(`
    CREATE TABLE comments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      post_id INT NOT NULL,
      user_id INT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_comment_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      CONSTRAINT fk_comment_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await q(`
    CREATE TABLE study_materials (
      id INT AUTO_INCREMENT PRIMARY KEY,
      group_id INT NOT NULL,
      user_id INT NOT NULL,
      title VARCHAR(200) NOT NULL,
      url VARCHAR(500) NOT NULL,
      description TEXT,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_mat_group FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE,
      CONSTRAINT fk_mat_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await q(`
    CREATE TABLE study_sessions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      group_id INT NOT NULL,
      title VARCHAR(200) NOT NULL,
      description TEXT,
      session_date DATE NOT NULL,
      session_time TIME NOT NULL,
      modality ENUM('PRESENCIAL','ONLINE') NOT NULL,
      location VARCHAR(255),
      created_by INT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_session_group FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE,
      CONSTRAINT fk_session_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  const adminPass = hashPassword("admin123");
  const studentPass = hashPassword("aluno123");
  await q(`
    INSERT INTO users (name, email, password_hash, role, institution, course, bio, interests)
    VALUES
    ('Administrador', 'admin@studymatch.com', '${adminPass}', 'ADMIN', 'UFCG', 'CoordenaÃ§Ã£o', 'Administrador da plataforma StudyMatch.', 'GestÃ£o, EducaÃ§Ã£o'),
    ('Ana Estudante', 'ana@studymatch.com', '${studentPass}', 'STUDENT', 'UFCG', 'CiÃªncia da ComputaÃ§Ã£o', 'Estudante interessada em web e banco de dados.', 'ProgramaÃ§Ã£o Web, Banco de Dados');
  `);

  await q(`
    INSERT INTO disciplines (name, code, description, course) VALUES
    ('ProgramaÃ§Ã£o Web', 'PWEB101', 'Desenvolvimento de aplicaÃ§Ãµes web com Next.js.', 'CiÃªncia da ComputaÃ§Ã£o'),
    ('Banco de Dados', 'BD201', 'Modelagem e consultas em bancos relacionais.', 'CiÃªncia da ComputaÃ§Ã£o'),
    ('Engenharia de Software', 'ES301', 'Processos, requisitos e prÃ¡ticas de engenharia de software.', 'CiÃªncia da ComputaÃ§Ã£o');
  `);

  await q(`
    INSERT INTO study_groups (name, description, objective, max_members, modality, location, schedule_pref, discipline_id, creator_id)
    VALUES
    ('Next.js na prÃ¡tica', 'Grupo para estudar React/Next.js seguindo as receitas da disciplina.', 'Dominar App Router e Server Actions', 8, 'ONLINE', 'https://meet.google.com/studymatch', 'Segundas 19h', 1, 2),
    ('SQL sem mistÃ©rio', 'Encontros para praticar modelagem e SQL.', 'Melhorar consultas e modelagem', 6, 'PRESENCIAL', 'Biblioteca Central - Sala 2', 'Quartas 14h', 2, 2);
  `);

  await q(`INSERT INTO group_members (group_id, user_id) VALUES (1, 2), (2, 2);`);
  await q(`
    INSERT INTO membership_requests (group_id, user_id, status, decided_at, decided_by)
    VALUES (1, 2, 'APROVADA', NOW(), 1), (2, 2, 'APROVADA', NOW(), 1);
  `);

  console.log("Migration completed successfully.");
  await db.quit();
}

migrate().catch((e) => {
  console.error("Migration failed:", e.message);
  process.exit(1);
});

