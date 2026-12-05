"use server";

import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getCurrentUser, requireAdmin } from "@/lib/auth";

export async function createGroupAction(formData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const objective = String(formData.get("objective") || "").trim();
  const maxMembers = Number(formData.get("max_members") || 10);
  const modality = String(formData.get("modality") || "ONLINE");
  const location = String(formData.get("location") || "").trim();
  const schedulePref = String(formData.get("schedule_pref") || "").trim();
  const disciplineId = Number(formData.get("discipline_id") || 0);

  if (!name || !description || !disciplineId) {
    redirect("/groups/new?error=Preencha+os+campos+obrigat%C3%B3rios.");
  }
  if (!["PRESENCIAL", "ONLINE"].includes(modality)) redirect("/groups/new?error=Modalidade+inv%C3%A1lida.");
  if (!Number.isFinite(maxMembers) || maxMembers < 2 || maxMembers > 100) {
    redirect("/groups/new?error=Capacidade+inv%C3%A1lida.");
  }

  const disc = await query("SELECT id FROM disciplines WHERE id = ? LIMIT 1", [disciplineId]);
  if (disc.length === 0) redirect("/groups/new?error=Disciplina+n%C3%A3o+encontrada.");

  const result = await query(
    `INSERT INTO study_groups (name, description, objective, max_members, modality, location, schedule_pref, discipline_id, creator_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, description, objective, maxMembers, modality, location, schedulePref, disciplineId, user.id]
  );

  // creator becomes a member for convenience, but does NOT gain approval power (RN05)
  await query("INSERT IGNORE INTO group_members (group_id, user_id) VALUES (?, ?)", [result.insertId, user.id]);
  await query(
    "INSERT IGNORE INTO membership_requests (group_id, user_id, status, decided_at, decided_by) VALUES (?, ?, 'APROVADA', NOW(), NULL)",
    [result.insertId, user.id]
  );

  redirect(`/groups/${result.insertId}?ok=Grupo+criado+com+sucesso.`);
}

export async function requestJoinAction(formData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const groupId = Number(formData.get("group_id") || 0);
  if (!groupId) redirect("/groups");

  const groupRows = await query(
    `SELECT g.id, g.max_members,
            (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS member_count
     FROM study_groups g WHERE g.id = ? LIMIT 1`,
    [groupId]
  );
  const group = groupRows[0];
  if (!group) redirect("/groups?error=Grupo+n%C3%A3o+encontrado.");

  const member = await query("SELECT id FROM group_members WHERE group_id=? AND user_id=? LIMIT 1", [groupId, user.id]);
  if (member.length > 0) redirect(`/groups/${groupId}?error=Voc%C3%AA+j%C3%A1+%C3%A9+membro+deste+grupo.`);

  const existing = await query(
    "SELECT id, status FROM membership_requests WHERE group_id=? AND user_id=? LIMIT 1",
    [groupId, user.id]
  );
  if (existing.length > 0) {
    const status = existing[0].status;
    if (status === "PENDENTE") redirect(`/groups/${groupId}?error=Voc%C3%AA+j%C3%A1+possui+uma+solicita%C3%A7%C3%A3o+pendente.`);
    if (status === "APROVADA") redirect(`/groups/${groupId}?error=Sua+solicita%C3%A7%C3%A3o+j%C3%A1+foi+aprovada.`);
    redirect(`/groups/${groupId}?error=J%C3%A1+existe+uma+solicita%C3%A7%C3%A3o+registrada+para+este+grupo.`);
  }

  if (Number(group.member_count) >= Number(group.max_members)) {
    redirect(`/groups/${groupId}?error=Este+grupo+atingiu+a+capacidade+m%C3%A1xima.`);
  }

  await query(
    "INSERT INTO membership_requests (group_id, user_id, status) VALUES (?, ?, 'PENDENTE')",
    [groupId, user.id]
  );
  redirect(`/groups/${groupId}?ok=Solicita%C3%A7%C3%A3o+enviada.+Aguarde+a+aprova%C3%A7%C3%A3o+do+administrador.`);
}

export async function decideRequestAction(formData) {
  const admin = await requireAdmin();
  const requestId = Number(formData.get("request_id") || 0);
  const decision = String(formData.get("decision") || "");
  if (!requestId || !["APROVADA", "REJEITADA"].includes(decision)) redirect("/admin/requests?error=A%C3%A7%C3%A3o+inv%C3%A1lida.");

  const rows = await query(
    `SELECT mr.id, mr.group_id, mr.user_id, mr.status, g.max_members,
            (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = mr.group_id) AS member_count
     FROM membership_requests mr
     JOIN study_groups g ON g.id = mr.group_id
     WHERE mr.id = ? LIMIT 1`,
    [requestId]
  );
  const req = rows[0];
  if (!req) redirect("/admin/requests?error=Solicita%C3%A7%C3%A3o+n%C3%A3o+encontrada.");
  if (req.status !== "PENDENTE") redirect("/admin/requests?error=Esta+solicita%C3%A7%C3%A3o+j%C3%A1+foi+avaliada.");

  if (decision === "APROVADA") {
    if (Number(req.member_count) >= Number(req.max_members)) {
      redirect("/admin/requests?error=Grupo+lotado.+N%C3%A3o+%C3%A9+poss%C3%ADvel+aprovar.");
    }
    await query("INSERT IGNORE INTO group_members (group_id, user_id) VALUES (?, ?)", [req.group_id, req.user_id]);
  }

  await query(
    "UPDATE membership_requests SET status=?, decided_at=NOW(), decided_by=? WHERE id=?",
    [decision, admin.id, requestId]
  );
  redirect("/admin/requests?ok=Solicita%C3%A7%C3%A3o+atualizada.");
}