"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function createDisciplineAction(formData) {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  const code = String(formData.get("code") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const course = String(formData.get("course") || "").trim();
  if (!name || !code) redirect("/admin/disciplines?error=Nome+e+c%C3%B3digo+s%C3%A3o+obrigat%C3%B3rios.");
  try {
    await query("INSERT INTO disciplines (name, code, description, course) VALUES (?, ?, ?, ?)", [name, code, description, course]);
  } catch (e) {
    redirect("/admin/disciplines?error=N%C3%A3o+foi+poss%C3%ADvel+salvar.+Verifique+se+o+c%C3%B3digo+j%C3%A1+existe.");
  }
  revalidatePath("/admin/disciplines");
  redirect("/admin/disciplines?ok=Disciplina+cadastrada.");
}

export async function updateDisciplineAction(formData) {
  await requireAdmin();
  const id = Number(formData.get("id") || 0);
  const name = String(formData.get("name") || "").trim();
  const code = String(formData.get("code") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const course = String(formData.get("course") || "").trim();
  const back = id ? `/admin/disciplines/${id}` : "/admin/disciplines";
  if (!id || !name || !code) redirect(`${back}?error=Dados+inv%C3%A1lidos.`);
  try {
    await query("UPDATE disciplines SET name=?, code=?, description=?, course=? WHERE id=?", [name, code, description, course, id]);
  } catch (e) {
    redirect(`${back}?error=Erro+ao+atualizar.+Verifique+o+c%C3%B3digo.`);
  }
  revalidatePath("/admin/disciplines");
  revalidatePath(`/admin/disciplines/${id}`);
  redirect(`${back}?ok=Disciplina+atualizada.`);
}

export async function deleteDisciplineAction(formData) {
  await requireAdmin();
  const id = Number(formData.get("id") || 0);
  const back = id ? `/admin/disciplines/${id}` : "/admin/disciplines";
  if (!id) redirect("/admin/disciplines?error=ID+inv%C3%A1lido.");
  try {
    await query("DELETE FROM disciplines WHERE id=?", [id]);
  } catch (e) {
    redirect(`${back}?error=N%C3%A3o+%C3%A9+poss%C3%ADvel+excluir+uma+disciplina+com+grupos+vinculados.`);
  }
  revalidatePath("/admin/disciplines");
  redirect("/admin/disciplines?ok=Disciplina+exclu%C3%ADda.");
}

export async function deleteGroupAction(formData) {
  await requireAdmin();
  const id = Number(formData.get("id") || 0);
  if (!id) redirect("/admin/groups?error=ID+inv%C3%A1lido.");
  await query("DELETE FROM study_groups WHERE id=?", [id]);
  revalidatePath("/admin/groups");
  redirect("/admin/groups?ok=Grupo+removido.");
}

export async function deleteUserAction(formData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("id") || 0);
  if (!id) redirect("/admin/users?error=ID+inv%C3%A1lido.");
  if (id === admin.id) redirect("/admin/users?error=Voc%C3%AA+n%C3%A3o+pode+excluir+a+pr%C3%B3pria+conta.");

  const rows = await query("SELECT id, name, role FROM users WHERE id=? LIMIT 1", [id]);
  const target = rows[0];
  if (!target) redirect("/admin/users?error=Usu%C3%A1rio+n%C3%A3o+encontrado.");

  await query("DELETE FROM users WHERE id=?", [id]);
  // A FK de sessions é ON DELETE CASCADE, mas garantimos limpeza explícita.
  await query("DELETE FROM sessions WHERE user_id=?", [id]);

  revalidatePath("/admin/users");
  redirect(`/admin/users?ok=Usu%C3%A1rio+${encodeURIComponent(target.name)}+removido.`);
}
