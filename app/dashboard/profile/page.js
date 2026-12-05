import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { updateProfileAction } from "@/app/actions/authActions";
import Form from "@/app/components/Form";

export const metadata = { title: "Meu perfil - StudyMatch" };

export default async function ProfilePage({ searchParams }) {
  const user = await getCurrentUser();
  if (!user) {
    const { redirect } = await import("next/navigation");
    redirect("/login");
  }
  const sp = await searchParams;
  const rows = await query("SELECT name, email, institution, course, bio, interests FROM users WHERE id=? LIMIT 1", [user.id]);
  const p = rows[0] || user;

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <h1>Meu perfil</h1>
      <p className="muted">Atualize suas informações para facilitar a conexão com outros estudantes.</p>
      {sp?.ok && <div className="success">{sp.ok}</div>}
      {sp?.error && <div className="error">{sp.error}</div>}
      <div className="card">
        <Form action={updateProfileAction}>
          <label>Nome *
            <input name="name" defaultValue={p.name || ""} required />
          </label>
          <label>E-mail
            <input value={p.email || ""} disabled />
          </label>
          <label>Instituição de ensino
            <input name="institution" defaultValue={p.institution || ""} />
          </label>
          <label>Curso
            <input name="course" defaultValue={p.course || ""} />
          </label>
          <label>Disciplinas de interesse
            <input name="interests" defaultValue={p.interests || ""} />
          </label>
          <label>Biografia
            <textarea name="bio" defaultValue={p.bio || ""} />
          </label>
          <button className="btn" type="submit">Salvar alterações</button>
        </Form>
      </div>
    </div>
  );
}
