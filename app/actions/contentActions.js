"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

async function assertGroupAccess(groupId) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const rows = await query(
    "SELECT id FROM group_members WHERE group_id=? AND user_id=? LIMIT 1",
    [groupId, user.id]
  );
  // Admin tem acesso de moderação; isso não significa matrícula como aluno.
  const isAdmin = user.role === "ADMIN";
  if (rows.length === 0 && !isAdmin) redirect(`/groups/${groupId}?error=Acesso+restrito+a+membros+aprovados.`);
  return user;
}

export async function createPostAction(formData) {
  const groupId = Number(formData.get("group_id") || 0);
  const content = String(formData.get("content") || "").trim();
  const user = await assertGroupAccess(groupId);
  if (!content) redirect(`/groups/${groupId}?error=Escreva+o+conte%C3%BAdo+da+publica%C3%A7%C3%A3o.#discussoes`);
  await query("INSERT INTO posts (group_id, user_id, content) VALUES (?, ?, ?)", [groupId, user.id, content]);
  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}?ok=Publica%C3%A7%C3%A3o+criada.#discussoes`);
}

export async function deletePostAction(formData) {
  const postId = Number(formData.get("post_id") || 0);
  const groupId = Number(formData.get("group_id") || 0);
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const rows = await query("SELECT id, user_id FROM posts WHERE id=? AND group_id=? LIMIT 1", [postId, groupId]);
  const post = rows[0];
  if (!post) redirect(`/groups/${groupId}?error=Publica%C3%A7%C3%A3o+n%C3%A3o+encontrada.#discussoes`);
  if (post.user_id !== user.id && user.role !== "ADMIN") redirect(`/groups/${groupId}?error=Sem+permiss%C3%A3o.#discussoes`);
  await query("DELETE FROM posts WHERE id=?", [postId]);
  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}?ok=Publica%C3%A7%C3%A3o+removida.#discussoes`);
}

export async function createCommentAction(formData) {
  const groupId = Number(formData.get("group_id") || 0);
  const postId = Number(formData.get("post_id") || 0);
  const content = String(formData.get("content") || "").trim();
  const user = await assertGroupAccess(groupId);
  if (!content) redirect(`/groups/${groupId}?error=Escreva+o+coment%C3%A1rio.#discussoes`);
  const post = await query("SELECT id FROM posts WHERE id=? AND group_id=? LIMIT 1", [postId, groupId]);
  if (post.length === 0) redirect(`/groups/${groupId}?error=Publica%C3%A7%C3%A3o+n%C3%A3o+encontrada.#discussoes`);
  await query("INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)", [postId, user.id, content]);
  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}?ok=Coment%C3%A1rio+adicionado.#discussoes`);
}

export async function deleteCommentAction(formData) {
  const groupId = Number(formData.get("group_id") || 0);
  const commentId = Number(formData.get("comment_id") || 0);
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const rows = await query(
    `SELECT c.id, c.user_id FROM comments c JOIN posts p ON p.id=c.post_id WHERE c.id=? AND p.group_id=? LIMIT 1`,
    [commentId, groupId]
  );
  const comment = rows[0];
  if (!comment) redirect(`/groups/${groupId}?error=Coment%C3%A1rio+n%C3%A3o+encontrado.#discussoes`);
  if (comment.user_id !== user.id && user.role !== "ADMIN") redirect(`/groups/${groupId}?error=Sem+permiss%C3%A3o.#discussoes`);
  await query("DELETE FROM comments WHERE id=?", [commentId]);
  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}?ok=Coment%C3%A1rio+removido.#discussoes`);
}

export async function createMaterialAction(formData) {
  const groupId = Number(formData.get("group_id") || 0);
  const title = String(formData.get("title") || "").trim();
  const url = String(formData.get("url") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const user = await assertGroupAccess(groupId);
  if (!title || !url) redirect(`/groups/${groupId}?error=Informe+t%C3%ADtulo+e+link+do+material.#materiais`);
  await query(
    "INSERT INTO study_materials (group_id, user_id, title, url, description) VALUES (?, ?, ?, ?, ?)",
    [groupId, user.id, title, url, description]
  );
  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}?ok=Material+compartilhado.#materiais`);
}

export async function deleteMaterialAction(formData) {
  const groupId = Number(formData.get("group_id") || 0);
  const materialId = Number(formData.get("material_id") || 0);
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const rows = await query("SELECT id, user_id FROM study_materials WHERE id=? AND group_id=? LIMIT 1", [materialId, groupId]);
  const mat = rows[0];
  if (!mat) redirect(`/groups/${groupId}?error=Material+n%C3%A3o+encontrado.#materiais`);
  if (mat.user_id !== user.id && user.role !== "ADMIN") redirect(`/groups/${groupId}?error=Sem+permiss%C3%A3o.#materiais`);
  await query("DELETE FROM study_materials WHERE id=?", [materialId]);
  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}?ok=Material+removido.#materiais`);
}

export async function createSessionAction(formData) {
  const groupId = Number(formData.get("group_id") || 0);
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const sessionDate = String(formData.get("session_date") || "");
  const sessionTime = String(formData.get("session_time") || "");
  const modality = String(formData.get("modality") || "ONLINE");
  const location = String(formData.get("location") || "").trim();
  const user = await assertGroupAccess(groupId);
  if (!title || !sessionDate || !sessionTime) redirect(`/groups/${groupId}?error=Preencha+os+campos+do+encontro.#encontros`);
  if (!["PRESENCIAL", "ONLINE"].includes(modality)) redirect(`/groups/${groupId}?error=Modalidade+inv%C3%A1lida.#encontros`);
  await query(
    `INSERT INTO study_sessions (group_id, title, description, session_date, session_time, modality, location, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [groupId, title, description, sessionDate, sessionTime, modality, location, user.id]
  );
  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}?ok=Encontro+criado.#encontros`);
}

export async function deleteSessionAction(formData) {
  const groupId = Number(formData.get("group_id") || 0);
  const sessionId = Number(formData.get("session_id") || 0);
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const rows = await query("SELECT id, created_by FROM study_sessions WHERE id=? AND group_id=? LIMIT 1", [sessionId, groupId]);
  const s = rows[0];
  if (!s) redirect(`/groups/${groupId}?error=Encontro+n%C3%A3o+encontrado.#encontros`);
  if (s.created_by !== user.id && user.role !== "ADMIN") redirect(`/groups/${groupId}?error=Sem+permiss%C3%A3o.#encontros`);
  await query("DELETE FROM study_sessions WHERE id=?", [sessionId]);
  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}?ok=Encontro+removido.#encontros`);
}
