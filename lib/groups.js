import { query } from "./db";

// Catálogo de grupos: consultas reutilizadas pelas rotas dinâmicas
// /groups, /groups/disciplina/[id], /groups/busca/[termo] e a rota combinada.

export async function getDisciplines() {
  try {
    return await query("SELECT id, name FROM disciplines ORDER BY name");
  } catch {
    return [];
  }
}

export async function findDiscipline(id) {
  const rows = await query("SELECT id, name FROM disciplines WHERE id = ? LIMIT 1", [id]);
  return rows[0] || null;
}

export async function listGroups({ q = "", disciplineId = 0 } = {}) {
  const conditions = [];
  const values = [];

  if (q) {
    conditions.push("(g.name LIKE ? OR g.description LIKE ?)");
    values.push(`%${q}%`, `%${q}%`);
  }
  if (disciplineId) {
    conditions.push("g.discipline_id = ?");
    values.push(Number(disciplineId));
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  try {
    return await query(
      `SELECT g.id, g.name, g.description, g.modality, g.max_members, g.location, g.schedule_pref,
              d.name AS discipline_name, u.name AS creator_name,
              (SELECT COUNT(*) FROM group_members gm JOIN users mu ON mu.id = gm.user_id
               WHERE gm.group_id = g.id AND mu.role = 'STUDENT') AS member_count
       FROM study_groups g
       JOIN disciplines d ON d.id = g.discipline_id
       JOIN users u ON u.id = g.creator_id
       ${where}
       ORDER BY g.created_at DESC`,
      values
    );
  } catch {
    return [];
  }
}

// Apenas estudantes podem solicitar/participar; admins moderam sem vínculo.
export async function getMembershipStatuses(user, groups) {
  const status = {};
  if (user?.role !== "STUDENT" || groups.length === 0) return status;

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

  for (const r of reqs) status[r.group_id] = r.status;
  for (const m of mems) status[m.group_id] = "MEMBRO";
  return status;
}
