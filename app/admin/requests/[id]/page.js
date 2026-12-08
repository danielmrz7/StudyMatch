import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { decideRequestAction } from "@/app/actions/groupActions";
import { formatDateTime } from "@/lib/format";
import Form from "@/app/components/Form";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Solicitação #${id} - Admin - StudyMatch` };
}

export default async function AdminRequestDetailPage({ params, searchParams }) {
  await requireAdmin();
  const { id } = await params;
  const requestId = Number(id);
  if (!requestId) notFound();

  const rows = await query(
    `SELECT mr.id, mr.status, mr.requested_at, mr.decided_at, mr.user_id, mr.group_id,
            u.name AS user_name, u.email AS user_email, u.role AS user_role,
            g.name AS group_name, g.max_members,
            a.name AS admin_name
     FROM membership_requests mr
     JOIN users u ON u.id = mr.user_id
     JOIN study_groups g ON g.id = mr.group_id
     LEFT JOIN users a ON a.id = mr.decided_by
     WHERE mr.id=? LIMIT 1`,
    [requestId]
  );
  const req = rows[0];
  if (!req) notFound();

  const [memberCount] = await query(
    `SELECT COUNT(*) AS total FROM group_members gm
     JOIN users u ON u.id = gm.user_id AND u.role = 'STUDENT'
     WHERE gm.group_id=?`,
    [req.group_id]
  );

  const sp = await searchParams;
  const back = `/admin/requests/${req.id}`;
  const full = Number(memberCount.total) >= Number(req.max_members);

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <p className="muted" style={{ marginBottom: 0 }}>
        <Link href="/admin/requests">← Voltar para solicitações</Link>
      </p>
      <h1>Solicitação #{req.id}</h1>
      <p className="muted">
        {req.user_name} → {req.group_name}
      </p>

      {sp?.ok && <div className="success">{sp.ok}</div>}
      {sp?.error && <div className="error">{sp.error}</div>}

      <div className="card">
        <h3>Situação</h3>
        <p>
          {req.status === "PENDENTE" && <span className="badge warn">Pendente</span>}
          {req.status === "APROVADA" && <span className="badge ok">Aprovada</span>}
          {req.status === "REJEITADA" && <span className="badge bad">Rejeitada</span>}
        </p>
        <p><strong>Solicitado em:</strong> {formatDateTime(req.requested_at)}</p>
        <p><strong>Decidido em:</strong> {req.decided_at ? formatDateTime(req.decided_at) : "-"}</p>
        <p><strong>Decidido por:</strong> {req.admin_name || "-"}</p>
        <p><strong>Ocupação do grupo:</strong> {memberCount.total}/{req.max_members} {full && <span className="badge bad">Lotado</span>}</p>
      </div>

      <div className="grid">
        <div className="card">
          <h3>Solicitante</h3>
          <p><Link href={`/admin/users/${req.user_id}`}>{req.user_name}</Link></p>
          <p className="muted">{req.user_email}</p>
          <p>{req.user_role === "ADMIN" ? <span className="badge">Admin</span> : <span className="badge ok">Estudante</span>}</p>
        </div>

        <div className="card">
          <h3>Grupo</h3>
          <p><Link href={`/admin/groups/${req.group_id}`}>{req.group_name}</Link></p>
          <Link className="btn secondary small" href={`/groups/${req.group_id}`}>Ver página pública</Link>
        </div>
      </div>

      {req.status === "PENDENTE" && (
        <div className="card">
          <h3>Decisão</h3>
          {req.user_role === "ADMIN" ? (
            <p className="error">Solicitações de administradores não podem ser aprovadas como estudantes.</p>
          ) : (
            <>
              {full && <p className="error">O grupo está lotado. Não é possível aprovar.</p>}
              <div className="row">
                <Form action={decideRequestAction}>
                  <input type="hidden" name="request_id" value={req.id} />
                  <input type="hidden" name="decision" value="APROVADA" />
                  <input type="hidden" name="next" value={back} />
                  <button className="btn" type="submit" disabled={full}>Aprovar</button>
                </Form>
                <Form action={decideRequestAction}>
                  <input type="hidden" name="request_id" value={req.id} />
                  <input type="hidden" name="decision" value="REJEITADA" />
                  <input type="hidden" name="next" value={back} />
                  <button className="btn danger" type="submit">Rejeitar</button>
                </Form>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
