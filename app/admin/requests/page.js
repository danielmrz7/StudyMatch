import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { decideRequestAction } from "@/app/actions/groupActions";
import Form from "@/app/components/Form";

export const metadata = { title: "Solicitações - Admin - StudyMatch" };

export default async function AdminRequestsPage({ searchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const requests = await query(
    `SELECT mr.id, mr.status, mr.requested_at, mr.decided_at,
            u.name AS user_name, u.email AS user_email, u.role AS user_role,
            g.name AS group_name,
            a.name AS admin_name
     FROM membership_requests mr
     JOIN users u ON u.id = mr.user_id
     JOIN study_groups g ON g.id = mr.group_id
     LEFT JOIN users a ON a.id = mr.decided_by
     ORDER BY (mr.status = 'PENDENTE') DESC, mr.requested_at DESC`
  );

  return (
    <div className="stack">
      <h1>Solicitações de participação</h1>
      <p className="muted">Aprove ou rejeite solicitações. O histórico é preservado.</p>
      {sp?.ok && <div className="success">{sp.ok}</div>}
      {sp?.error && <div className="error">{sp.error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Solicitante</th><th>Grupo</th><th>Data</th><th>Status</th><th>Decisão</th><th>Ações</th></tr></thead>
            <tbody>
              {requests.length === 0 && <tr><td colSpan="6" className="muted">Nenhuma solicitação registrada.</td></tr>}
              {requests.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.user_name}
                    <span className="badge" style={{ marginLeft: 8 }}>{r.user_role === "ADMIN" ? "Admin" : "Estudante"}</span>
                    <div className="meta">{r.user_email}</div>
                  </td>
                  <td>{r.group_name}</td>
                  <td>{new Date(r.requested_at).toLocaleString("pt-BR")}</td>
                  <td>
                    {r.status === "PENDENTE" && <span className="badge warn">Pendente</span>}
                    {r.status === "APROVADA" && <span className="badge ok">Aprovada</span>}
                    {r.status === "REJEITADA" && <span className="badge bad">Rejeitada</span>}
                  </td>
                  <td className="meta">{r.admin_name ? `${r.admin_name} em ${new Date(r.decided_at).toLocaleString("pt-BR")}` : "-"}</td>
                  <td>
                    <div className="row">
                      {r.status === "PENDENTE" ? (
                        <>
                          <Form action={decideRequestAction}>
                            <input type="hidden" name="request_id" value={r.id} />
                            <input type="hidden" name="decision" value="APROVADA" />
                            <button className="btn small" type="submit">Aprovar</button>
                          </Form>
                          <Form action={decideRequestAction}>
                            <input type="hidden" name="request_id" value={r.id} />
                            <input type="hidden" name="decision" value="REJEITADA" />
                            <button className="btn danger small" type="submit">Rejeitar</button>
                          </Form>
                        </>
                      ) : <span className="muted">—</span>}
                      <Link className="btn secondary small" href={`/admin/requests/${r.id}`}>Detalhes</Link>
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
