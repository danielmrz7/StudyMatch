"use server";

import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { createSession, destroySession, getCurrentUser, hashPassword } from "@/lib/auth";

export async function registerAction(formData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const institution = String(formData.get("institution") || "").trim();
  const course = String(formData.get("course") || "").trim();
  const bio = String(formData.get("bio") || "").trim();
  const interests = String(formData.get("interests") || "").trim();

  if (!name || !email || !password) {
    redirect("/register?error=Preencha+nome,+e-mail+e+senha.");
  }
  if (password.length < 6) {
    redirect("/register?error=A+senha+deve+ter+ao+menos+6+caracteres.");
  }

  const existing = await query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
  if (existing.length > 0) {
    redirect("/register?error=Este+e-mail+j%C3%A1+est%C3%A1+cadastrado.");
  }

  const passwordHash = hashPassword(password);
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role, institution, course, bio, interests)
     VALUES (?, ?, ?, 'STUDENT', ?, ?, ?, ?)`,
    [name, email, passwordHash, institution, course, bio, interests]
  );

  const userId = result.insertId;
  await createSession(userId);
  redirect("/dashboard");
}

export async function loginAction(formData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const mode = String(formData.get("mode") || "student");
  const loginPath = mode === "admin" ? "/login/admin" : "/login/aluno";

  if (!email || !password) {
    redirect(`${loginPath}?error=Informe+e-mail+e+senha.`);
  }
  const rows = await query("SELECT id, password_hash, role FROM users WHERE email = ? LIMIT 1", [email]);
  const user = rows[0];
  if (!user || user.password_hash !== hashPassword(password)) {
    redirect(`${loginPath}?error=Credenciais+inv%C3%A1lidas.`);
  }

  if (mode === "admin" && user.role !== "ADMIN") {
    redirect("/login/admin?error=Esta+conta+n%C3%A3o+tem+permiss%C3%A3o+de+administrador.");
  }
  if (mode === "student" && user.role === "ADMIN") {
    // Admins can still use the student area, but guide them to the right place.
    await createSession(user.id);
    redirect("/admin");
  }

  await createSession(user.id);
  redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function updateProfileAction(formData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const name = String(formData.get("name") || "").trim();
  const institution = String(formData.get("institution") || "").trim();
  const course = String(formData.get("course") || "").trim();
  const bio = String(formData.get("bio") || "").trim();
  const interests = String(formData.get("interests") || "").trim();

  if (!name) redirect("/dashboard/profile?error=O+nome+%C3%A9+obrigat%C3%B3rio.");

  await query(
    "UPDATE users SET name=?, institution=?, course=?, bio=?, interests=? WHERE id=?",
    [name, institution, course, bio, interests, user.id]
  );
  redirect("/dashboard/profile?ok=Perfil+atualizado+com+sucesso.");
}
