import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { deleteUserAction } from "@/app/actions/adminActions";
import Form from "@/app/components/Form";

export const metadata = { title: "Usuários - Admin - StudyMatch" };

export default async function AdminUsersPage({ searchParams }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const users = await query(
    `SELECT id, name, email, role, institution, course, created_at
     FROM users ORDER BY created_at DESC`
  );

  return (
    <div className="stack">
      <h1>Usuários cadastrados</h1>
      <p className="muted">Consulta e gerenciamento de estudantes e administradores da plataforma.</p>
      {sp?.ok && <div className="success">{sp.ok}</div>}
      {sp?.error && <div className="error">{sp.error}</div>}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Instituição</th><th>Curso</th><th>Cadastro</th><th>Ações</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><Link href={`/admin/users/${u.id}`}>{u.name}</Link></td>
                  <td>{u.email}</td>
                  <td>{u.role === "ADMIN" ? <span className="badge">Admin</span> : <span className="badge ok">Estudante</span>}</td>
                  <td>{u.institution || "-"}</td>
                  <td>{u.course || "-"}</td>
                  <td>{new Date(u.created_at).toLocaleDateString("pt-BR")}</td>
                  <td>
                    <div className="row">
                      <Link className="btn secondary small" href={`/admin/users/${u.id}`}>Detalhes</Link>
                      {u.id === admin.id ? (
                        <span className="muted">Sua conta</span>
                      ) : (
                        <Form action={deleteUserAction} confirmMessage="Deseja realmente excluir este usuário?">
                          <input type="hidden" name="id" value={u.id} />
                          <button className="btn danger small" type="submit" title="Excluir usuário" aria-label={`Excluir ${u.name}`}>Excluir</button>
                        </Form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
