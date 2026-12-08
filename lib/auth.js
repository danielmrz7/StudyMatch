import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "./db";
import crypto from "crypto";

const SESSION_COOKIE = "studymatch_session";

export function hashPassword(password) {
  return crypto.createHash("sha256").update(String(password)).digest("hex");
}

export function makeSessionToken() {
  return crypto.randomBytes(32).toString("hex");
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await query(
    `SELECT u.id, u.name, u.email, u.role, u.institution, u.course, u.bio
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > NOW()
     LIMIT 1`,
    [token]
  );
  return rows[0] || null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect(`/dashboard/${user.id}`);
  return user;
}

export async function requireStudent() {
  const user = await requireUser();
  if (user.role === "ADMIN") redirect("/admin");
  return user;
}

export async function createSession(userId) {
  // Invalida sessões anteriores para garantir apenas uma sessão ativa por usuário.
  await query("DELETE FROM sessions WHERE user_id = ?", [userId]);

  const token = makeSessionToken();
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await query(
    "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)",
    [token, userId, expires]
  );
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await query("DELETE FROM sessions WHERE token = ?", [token]);
    cookieStore.delete(SESSION_COOKIE);
  }
}
