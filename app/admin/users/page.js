import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export const metadata = { title: "Usuários - Admin - StudyMatch" };

export default async function AdminUsersPage() {
  await requireAdmin();
  const users = await query(
    `SELECT id, name, email, role, institution, course, created_at
     FROM users ORDER BY created_at DESC`
  );

  return (
    <div className="stack">
      <h1>Usuários cadastrados</h1>
      <p className="muted">Consulta de estudantes e administradores da plataforma.</p>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Instituição</th><th>Curso</th><th>Cadastro</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.role === "ADMIN" ? <span className="badge">Admin</span> : <span className="badge ok">Estudante</span>}</td>
                  <td>{u.institution || "-"}</td>
                  <td>{u.course || "-"}</td>
                  <td>{new Date(u.created_at).toLocaleDateString("pt-BR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
