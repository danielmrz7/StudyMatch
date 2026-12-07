import Link from "next/link";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requestJoinAction } from "@/app/actions/groupActions";
import Form from "@/app/components/Form";

export const metadata = { title: "Grupos - StudyMatch" };

export default async function GroupsPage({ searchParams }) {
  const params = await searchParams;
  const q = String(params?.q || "").trim();
  const discipline = String(params?.discipline || "").trim();
  const user = await getCurrentUser();

  let disciplines = [];
  try { disciplines = await query("SELECT id, name FROM disciplines ORDER BY name"); } catch { disciplines = []; }

  let groups = [];
  try {
    const conditions = [];
    const values = [];
    if (q) { conditions.push("(g.name LIKE ? OR g.description LIKE ?)"); values.push(`%${q}%`, `%${q}%`); }
    if (discipline) { conditions.push("g.discipline_id = ?"); values.push(Number(discipline)); }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    groups = await query(
      `SELECT g.id, g.name, g.description, g.modality, g.max_members, g.location, g.schedule_pref,
              d.name AS discipline_name, u.name AS creator_name,
              (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS member_count
       FROM study_groups g
       JOIN disciplines d ON d.id = g.discipline_id
       JOIN users u ON u.id = g.creator_id
       ${where}
       ORDER BY g.created_at DESC`,
      values
    );
  } catch { groups = []; }

  // map user status per group
  let myStatus = {};
  if (user && groups.length) {
    const ids = groups.map((g) => g.id);
    const placeholders = ids.map(() => "?").join(",");
    const reqs = await query(
      `SELECT group_id, status FROM membership_requests WHERE user_id=? AND group_id IN (${placeholders})`,
      [user.id, ...ids]
    );
    const mems = await query(
      `SELECT group_id FROM group_members WHERE user_id=? AND group_id IN (${placeholders})`,
      [user.id, ...ids]
    );
    for (const r of reqs) myStatus[r.group_id] = r.status;
    for (const m of mems) myStatus[m.group_id] = "MEMBRO";
  }

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1>Grupos de estudo</h1>
          <p className="muted">Explore grupos públicos e solicite participação nos temas do seu interesse.</p>
        </div>
        {user?.role === "ADMIN" && <Link className="btn" href="/groups/new">Criar grupo</Link>}
      </div>

      <div className="card">
        <form method="get" className="row" style={{ alignItems: "end" }}>
          <label style={{ flex: 1, minWidth: 220 }}>Buscar
            <input name="q" defaultValue={q} placeholder="Nome ou descrição" />
          </label>
          <label style={{ minWidth: 220 }}>Disciplina
            <select name="discipline" defaultValue={discipline}>
              <option value="">Todas</option>
              {disciplines.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <button className="btn" type="submit">Filtrar</button>
          <Link className="btn secondary" href="/groups">Limpar</Link>
        </form>
      </div>

      <div className="grid">
        {groups.length === 0 && <div className="card"><p className="muted">Nenhum grupo encontrado.</p></div>}
        {groups.map((g) => {
          const status = myStatus[g.id];
          const full = Number(g.member_count) >= Number(g.max_members);
          return (
            <div className="card" key={g.id}>
              <p className="muted">{g.discipline_name} · {g.modality}</p>
              <h3>{g.name}</h3>
              <p>{g.description}</p>
              <p className="meta">{g.member_count}/{g.max_members} participantes · Criado por {g.creator_name}</p>
              <div className="row" style={{ marginTop: 10 }}>
                <Link className="btn secondary small" href={`/groups/${g.id}`}>Ver detalhes</Link>
                {user && !status && !full && (
                  <Form action={requestJoinAction}>
                    <input type="hidden" name="group_id" value={g.id} />
                    <button className="btn small" type="submit">Solicitar participação</button>
                  </Form>
                )}
                {user && !status && full && <span className="badge bad">Lotado</span>}
                {status === "PENDENTE" && <span className="badge warn">Solicitação pendente</span>}
                {status === "APROVADA" && <span className="badge ok">Aprovado</span>}
                {status === "REJEITADA" && <span className="badge bad">Solicitação rejeitada</span>}
                {status === "MEMBRO" && <span className="badge ok">Membro</span>}
                {!user && <span className="muted">Faça login para solicitar entrada.</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
