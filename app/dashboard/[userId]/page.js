import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export async function generateMetadata({ params }) {
  const { userId } = await params;
  return { title: `Meu painel #${userId} - StudyMatch` };
}

export default async function DashboardPage({ params }) {
  const user = await requireStudent();
  const { userId } = await params;

  // Cada estudante só acessa o próprio painel; a URL carrega o ID do usuário.
  if (String(user.id) !== String(userId)) redirect(`/dashboard/${user.id}`);

  const myGroups = await query(
    `SELECT g.id, g.name, d.name AS discipline_name, g.modality
     FROM group_members gm
     JOIN users mu ON mu.id = gm.user_id AND mu.role = 'STUDENT'
     JOIN study_groups g ON g.id = gm.group_id
     JOIN disciplines d ON d.id = g.discipline_id
     WHERE gm.user_id = ?
     ORDER BY g.name`,
    [user.id]
  );

  const myRequests = await query(
    `SELECT mr.id, mr.status, mr.requested_at, g.name AS group_name
     FROM membership_requests mr
     JOIN users mu ON mu.id = mr.user_id AND mu.role = 'STUDENT'
     JOIN study_groups g ON g.id = mr.group_id
     WHERE mr.user_id = ?
     ORDER BY mr.requested_at DESC
     LIMIT 10`,
    [user.id]
  );

  let upcoming = [];
  if (myGroups.length) {
    const ids = myGroups.map((g) => g.id);
    const ph = ids.map(() => "?").join(",");
    upcoming = await query(
      `SELECT s.id, s.title, s.session_date, s.session_time, s.modality, g.name AS group_name, g.id AS group_id
       FROM study_sessions s
       JOIN study_groups g ON g.id = s.group_id
       WHERE s.group_id IN (${ph}) AND s.session_date >= CURDATE()
       ORDER BY s.session_date ASC, s.session_time ASC
       LIMIT 8`,
      ids
    );
  }

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1>Meu painel</h1>
          <p className="muted">Bem-vindo(a), {user.name}. Acompanhe seus grupos e solicitações.</p>
        </div>
        <Link className="btn secondary" href={`/users/${user.id}`}>Editar perfil</Link>
      </div>

      <div className="grid">
        <div className="card"><h3>{myGroups.length}</h3><p className="muted">Grupos que participo</p></div>
        <div className="card"><h3>{myRequests.filter(r=>r.status==='PENDENTE').length}</h3><p className="muted">Solicitações pendentes</p></div>
        <div className="card"><h3>{upcoming.length}</h3><p className="muted">Próximos encontros</p></div>
      </div>

      <div className="split">
        <div className="card">
          <h3>Meus grupos</h3>
          {myGroups.length === 0 && <p className="muted">Você ainda não participa de grupos. <Link href="/groups">Explorar grupos</Link></p>}
          <ul>
            {myGroups.map((g) => (
              <li key={g.id} style={{ marginBottom: 8 }}>
                <Link href={`/groups/${g.id}`}>{g.name}</Link>
                <span className="muted"> — {g.discipline_name} ({g.modality})</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3>Minhas solicitações</h3>
          {myRequests.length === 0 && <p className="muted">Nenhuma solicitação.</p>}
          <ul>
            {myRequests.map((r) => (
              <li key={r.id} style={{ marginBottom: 8 }}>
                {r.group_name} — {r.status === 'PENDENTE' && <span className="badge warn">Pendente</span>}
                {r.status === 'APROVADA' && <span className="badge ok">Aprovada</span>}
                {r.status === 'REJEITADA' && <span className="badge bad">Rejeitada</span>}
                <div className="meta">{formatDateTime(r.requested_at)}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card">
        <h3>Próximos encontros</h3>
        {upcoming.length === 0 && <p className="muted">Nenhum encontro agendado nos seus grupos.</p>}
        <div className="table-wrap">
          <table>
            <thead><tr><th>Data</th><th>Hora</th><th>Encontro</th><th>Grupo</th><th>Modalidade</th></tr></thead>
            <tbody>
              {upcoming.map((s) => (
                <tr key={s.id}>
                  <td>{String(s.session_date).slice(0,10)}</td>
                  <td>{String(s.session_time).slice(0,5)}</td>
                  <td>{s.title}</td>
                  <td><Link href={`/groups/${s.group_id}`}>{s.group_name}</Link></td>
                  <td>{s.modality}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
