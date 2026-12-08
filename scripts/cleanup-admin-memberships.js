const path = require("path");
require("dotenv").config({ path: path.resolve(process.cwd(), ".env.local") });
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
  // Remove vínculos antigos de admin como aluno/membro (grupos criados antes da correção).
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
    `Limpeza concluída: ${members.affectedRows} participação(ões) e ${requests.affectedRows} solicitação(ões) de administradores removidas.`
  );
  await db.quit();
}

cleanup().catch(async (e) => {
  console.error("Falha na limpeza:", e.message);
  await db.quit();
  process.exit(1);
});
