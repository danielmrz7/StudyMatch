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

async function cleanup() {
  // Remove vÃ­nculos antigos de admin como aluno/membro (grupos criados antes da correÃ§Ã£o).
  const members = await db.query(
    `DELETE gm FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     WHERE u.role = 'ADMIN'`
  );
  const requests = await db.query(
    `DELETE mr FROM membership_requests mr
     JOIN users u ON u.id = mr.user_id
     WHERE u.role = 'ADMIN'`
  );

  console.log(
    `Limpeza concluÃ­da: ${members.affectedRows} participaÃ§Ã£o(Ãµes) e ${requests.affectedRows} solicitaÃ§Ã£o(Ãµes) de administradores removidas.`
  );
  await db.quit();
}

cleanup().catch(async (e) => {
  console.error("Falha na limpeza:", e.message);
  await db.quit();
  process.exit(1);
});


