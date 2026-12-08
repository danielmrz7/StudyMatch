import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { deleteUserAction } from "@/app/actions/adminActions";
import { formatDate, formatDateTime } from "@/lib/format";
import Form from "@/app/components/Form";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Usuário #${id} - Admin - StudyMatch` };
}

export default async function AdminUserDetailPage({ params }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const userId = Number(id);
  if (!userId) notFound();

  const rows = await query(
    `SELECT id, name, email, role, institution, course, bio, interests, created_at
     FROM users WHERE id=? LIMIT 1`,
    [userId]
  );
  const user = rows[0];
  if (!user) notFound();

  const memberships = await query(
    `SELECT g.id, g.name, d.name AS discipline_name, gm.joined_at
     FROM group_members gm
     JOIN study_groups g ON g.id = gm.group_id
     JOIN disciplines d ON d.id = g.discipline_id
     WHERE gm.user_id=?
     ORDER BY g.name`,
    [userId]
  );

  const requests = await query(
    `SELECT mr.id, mr.status, mr.requested_at, mr.decided_at, g.id AS group_id, g.name AS group_name
     FROM membership_requests mr
     JOIN study_groups g ON g.id = mr.group_id
     WHERE mr.user_id=?
     ORDER BY mr.requested_at DESC`,
    [userId]
  );

  const isSelf = user.id === admin.id;

  return (
    <div className="stack" style={{ maxWidth: 900 }}>
      <p className="muted" style={{ marginBottom: 0 }}>
        <Link href="/admin/users">← Voltar para usuários</Link>
      </p>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1>{user.name}</h1>
          <p className="muted">{user.email}</p>
        </div>
        <div className="row">
          <span className={user.role === "ADMIN" ? "badge" : "badge ok"}>
            {user.role === "ADMIN" ? "Admin" : "Estudante"}
          </span>
          <Link className="btn secondary small" href={`/users/${user.id}`}>Ver perfil</Link>
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h3>Dados</h3>
          <p><strong>Instituição:</strong> {user.institution || "-"}</p>
          <p><strong>Curso:</strong> {user.course || "-"}</p>
          <p><strong>Interesses:</strong> {user.interests || "-"}</p>
          <p><strong>Cadastro:</strong> {formatDate(user.created_at)}</p>
          {user.bio && <p style={{ whiteSpace: "pre-wrap" }}><strong>Bio:</strong> {user.bio}</p>}
        </div>

        <div className="card">
          <h3>Ações</h3>
          {isSelf ? (
            <p className="muted">Você não pode excluir a própria conta por aqui.</p>
          ) : (
            <Form action={deleteUserAction} confirmMessage="Deseja realmente excluir este usuário?">
              <input type="hidden" name="id" value={user.id} />
              <p className="muted">A exclusão remove também grupos criados, participações e solicitações deste usuário.</p>
              <button className="btn danger" type="submit">Excluir usuário</button>
            </Form>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Grupos como membro ({memberships.length})</h3>
        {memberships.length === 0 && <p className="muted">Não participa de nenhum grupo.</p>}
        {memberships.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Grupo</th><th>Disciplina</th><th>Entrou em</th></tr></thead>
              <tbody>
                {memberships.map((m) => (
                  <tr key={m.id}>
                    <td><Link href={`/groups/${m.id}`}>{m.name}</Link></td>
                    <td>{m.discipline_name}</td>
                    <td>{formatDateTime(m.joined_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Solicitações ({requests.length})</h3>
        {requests.length === 0 && <p className="muted">Nenhuma solicitação registrada.</p>}
        {requests.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Grupo</th><th>Status</th><th>Solicitado em</th><th>Decidido em</th><th>Ações</th></tr></thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td><Link href={`/groups/${r.group_id}`}>{r.group_name}</Link></td>
                    <td>
                      {r.status === "PENDENTE" && <span className="badge warn">Pendente</span>}
                      {r.status === "APROVADA" && <span className="badge ok">Aprovada</span>}
                      {r.status === "REJEITADA" && <span className="badge bad">Rejeitada</span>}
                    </td>
                    <td>{formatDateTime(r.requested_at)}</td>
                    <td>{r.decided_at ? formatDateTime(r.decided_at) : "-"}</td>
                    <td><Link href={`/admin/requests/${r.id}`}>Detalhes</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
