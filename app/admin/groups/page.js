import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { deleteGroupAction } from "@/app/actions/adminActions";
import Form from "@/app/components/Form";

export const metadata = { title: "Grupos - Admin - StudyMatch" };

export default async function AdminGroupsPage({ searchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const groups = await query(
    `SELECT g.id, g.name, g.modality, g.max_members, d.name AS discipline_name, u.name AS creator_name,
            (SELECT COUNT(*) FROM group_members gm JOIN users mu ON mu.id = gm.user_id
             WHERE gm.group_id = g.id AND mu.role = 'STUDENT') AS member_count
     FROM study_groups g
     JOIN disciplines d ON d.id = g.discipline_id
     JOIN users u ON u.id = g.creator_id
     ORDER BY g.created_at DESC`
  );

  return (
    <div className="stack">
      <h1>Gerenciar grupos</h1>
      <p className="muted">Consulte e administre os grupos de estudo.</p>
      {sp?.ok && <div className="success">{sp.ok}</div>}
      {sp?.error && <div className="error">{sp.error}</div>}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Grupo</th><th>Disciplina</th><th>Criador</th><th>Modalidade</th><th>Membros</th><th>Ações</th></tr></thead>
            <tbody>
              {groups.length === 0 && <tr><td colSpan="6" className="muted">Nenhum grupo cadastrado.</td></tr>}
              {groups.map((g) => (
                <tr key={g.id}>
                  <td><Link href={`/admin/groups/${g.id}`}>{g.name}</Link></td>
                  <td>{g.discipline_name}</td>
                  <td>{g.creator_name}</td>
                  <td>{g.modality}</td>
                  <td>{g.member_count}/{g.max_members}</td>
                  <td>
                    <div className="row">
                      <Link className="btn secondary small" href={`/groups/${g.id}`}>Ver</Link>
                      <Form action={deleteGroupAction} confirmMessage="Deseja realmente excluir este grupo?">
                        <input type="hidden" name="id" value={g.id} />
                        <button className="btn danger small" type="submit">Excluir</button>
                      </Form>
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
