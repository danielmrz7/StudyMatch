import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { deleteGroupAction } from "@/app/actions/adminActions";
import { formatDate } from "@/lib/format";
import Form from "@/app/components/Form";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Grupo #${id} - Admin - StudyMatch` };
}

export default async function AdminGroupDetailPage({ params }) {
  await requireAdmin();
  const { id } = await params;
  const groupId = Number(id);
  if (!groupId) notFound();

  const rows = await query(
    `SELECT g.*, d.name AS discipline_name, u.name AS creator_name,
            (SELECT COUNT(*) FROM group_members gm JOIN users mu ON mu.id = gm.user_id
             WHERE gm.group_id = g.id AND mu.role = 'STUDENT') AS member_count
     FROM study_groups g
     JOIN disciplines d ON d.id = g.discipline_id
     JOIN users u ON u.id = g.creator_id
     WHERE g.id=? LIMIT 1`,
    [groupId]
  );
  const group = rows[0];
  if (!group) notFound();

  const members = await query(
    `SELECT u.id, u.name, u.email, u.course, gm.joined_at
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id AND u.role = 'STUDENT'
     WHERE gm.group_id=?
     ORDER BY u.name`,
    [groupId]
  );

  const requests = await query(
    `SELECT mr.id, mr.user_id, mr.status, mr.requested_at, u.name AS user_name, u.email AS user_email
     FROM membership_requests mr
     JOIN users u ON u.id = mr.user_id
     WHERE mr.group_id=?
     ORDER BY (mr.status = 'PENDENTE') DESC, mr.requested_at DESC`,
    [groupId]
  );

  return (
    <div className="stack" style={{ maxWidth: 900 }}>
      <p className="muted" style={{ marginBottom: 0 }}>
        <Link href="/admin/groups">← Voltar para grupos</Link>
      </p>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1>{group.name}</h1>
          <p className="muted">
            {group.discipline_name} · {group.modality} · {group.member_count}/{group.max_members} participantes
          </p>
        </div>
        <div className="row">
          <Link className="btn secondary small" href={`/groups/${group.id}`}>Ver página pública</Link>
          <Link className="btn secondary small" href={`/groups/disciplina/${group.discipline_id}`}>Ver disciplina</Link>
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h3>Informações</h3>
          <p>{group.description}</p>
          {group.objective && <p><strong>Objetivo:</strong> {group.objective}</p>}
          <p><strong>Horários:</strong> {group.schedule_pref || "A combinar"}</p>
          <p><strong>Local/link:</strong> {group.location || "A combinar"}</p>
          <p className="meta">Criado por {group.creator_name} em {formatDate(group.created_at)}</p>
        </div>

        <div className="card">
          <h3>Moderação</h3>
          <p className="muted">Excluir o grupo remove publicações, materiais, encontros, membros e solicitações vinculados.</p>
          <Form action={deleteGroupAction} confirmMessage="Deseja realmente excluir este grupo?">
            <input type="hidden" name="id" value={group.id} />
            <button className="btn danger" type="submit">Excluir grupo</button>
          </Form>
        </div>
      </div>

      <div className="card">
        <h3>Participantes ({members.length})</h3>
        {members.length === 0 && <p className="muted">Nenhum participante ainda.</p>}
        {members.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Nome</th><th>E-mail</th><th>Curso</th><th>Entrou em</th></tr></thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id}>
                    <td><Link href={`/admin/users/${m.id}`}>{m.name}</Link></td>
                    <td>{m.email}</td>
                    <td>{m.course || "-"}</td>
                    <td>{formatDate(m.joined_at)}</td>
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
              <thead><tr><th>Solicitante</th><th>E-mail</th><th>Status</th><th>Data</th><th>Ações</th></tr></thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td><Link href={`/admin/users/${r.user_id}`}>{r.user_name}</Link></td>
                    <td>{r.user_email}</td>
                    <td>
                      {r.status === "PENDENTE" && <span className="badge warn">Pendente</span>}
                      {r.status === "APROVADA" && <span className="badge ok">Aprovada</span>}
                      {r.status === "REJEITADA" && <span className="badge bad">Rejeitada</span>}
                    </td>
                    <td>{formatDate(r.requested_at)}</td>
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
