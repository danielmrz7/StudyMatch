import mysql from "serverless-mysql";

const sslEnabled = String(process.env.DB_SSL || "").toLowerCase() === "true";

export const db = mysql({
  // Em ambiente serverless a conexão é reaproveitada entre invocações.
  // O gerenciamento automático do serverless-mysql (db.end) pode encerrar
  // uma conexão que outra consulta ainda está usando, causando
  // "Connection closed." durante a renderização concorrente do App Router.
  manageConns: false,
  config: {
    host: process.env.HOST,
    database: process.env.DATABASE,
    user: process.env.DBUSERNAME,
    password: process.env.DBPASSWORD,
    port: process.env.DBPORT ? Number(process.env.DBPORT) : 3306,
    ...(sslEnabled ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } } : {}),
  },
});

// O serverless-mysql mantém uma única conexão por instância do módulo.
// Serializamos as consultas para evitar concorrência nessa conexão.
let queue = Promise.resolve();

function runQuery(sql, values) {
  return db.query(sql, values).then((result) => JSON.parse(JSON.stringify(result)));
}

export function query(sql, values = []) {
  const result = queue.then(() => runQuery(sql, values));
  queue = result.catch(() => {});
  return result;
}
