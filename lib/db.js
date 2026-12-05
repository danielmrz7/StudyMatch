import mysql from "serverless-mysql";

const sslEnabled = String(process.env.DB_SSL || "").toLowerCase() === "true";

export const db = mysql({
  config: {
    host: process.env.HOST,
    database: process.env.DATABASE,
    user: process.env.DBUSERNAME,
    password: process.env.DBPASSWORD,
    port: process.env.DBPORT ? Number(process.env.DBPORT) : 3306,
    ...(sslEnabled ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } } : {}),
  },
});

export async function query(sql, values = []) {
  try {
    const result = await db.query(sql, values);
    await db.end();
    return JSON.parse(JSON.stringify(result));
  } catch (e) {
    await db.end();
    throw e;
  }
}