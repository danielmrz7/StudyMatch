import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { updateProfileAction } from "@/app/actions/authActions";
import { formatDate } from "@/lib/format";
import Form from "@/app/components/Form";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Perfil #${id} - StudyMatch` };
}

export default async function UserProfilePage({ params, searchParams }) {
  const current = await getCurrentUser();
  if (!current) redirect("/login");

  const { id } = await params;
  const userId = Number(id);
  if (!userId) notFound();

  const rows = await query(
    `SELECT id, name, email, role, institution, course, bio, interests, created_at
     FROM users WHERE id = ? LIMIT 1`,
    [userId]
  );
  const profile = rows[0];
  if (!profile) notFound();

  const isSelf = current.id === profile.id;
  const isAdmin = current.role === "ADMIN";
  // Perfil é privado: apenas o próprio usuário ou um administrador pode ver.
  if (!isSelf && !isAdmin) notFound();

  const sp = await searchParams;
  const backHref = isSelf ? `/dashboard/${current.id}` : `/admin/users/${profile.id}`;
  const backLabel = isSelf ? "← Voltar ao painel" : "← Voltar ao usuário (admin)";

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <p className="muted" style={{ marginBottom: 0 }}>
        <Link href={backHref}>{backLabel}</Link>
      </p>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1>{isSelf ? "Meu perfil" : `Perfil de ${profile.name}`}</h1>
          <p className="muted">
            {isSelf
              ? "Atualize suas informações para facilitar a conexão com outros estudantes."
              : "Visualização administrativa do perfil do usuário."}
          </p>
        </div>
        {profile.role === "ADMIN" ? <span className="badge">Admin</span> : <span className="badge ok">Estudante</span>}
      </div>

      {sp?.ok && <div className="success">{sp.ok}</div>}
      {sp?.error && <div className="error">{sp.error}</div>}

      <div className="card">
        {isSelf ? (
          <Form action={updateProfileAction}>
            <label>Nome *
              <input name="name" defaultValue={profile.name || ""} required />
            </label>
            <label>E-mail
              <input value={profile.email || ""} disabled />
            </label>
            <label>Instituição de ensino
              <input name="institution" defaultValue={profile.institution || ""} />
            </label>
            <label>Curso
              <input name="course" defaultValue={profile.course || ""} />
            </label>
            <label>Disciplinas de interesse
              <input name="interests" defaultValue={profile.interests || ""} />
            </label>
            <label>Biografia
              <textarea name="bio" defaultValue={profile.bio || ""} />
            </label>
            <button className="btn" type="submit">Salvar alterações</button>
          </Form>
        ) : (
          <dl className="stack" style={{ margin: 0 }}>
            <div><dt className="meta">Nome</dt><dd style={{ margin: 0 }}>{profile.name}</dd></div>
            <div><dt className="meta">E-mail</dt><dd style={{ margin: 0 }}>{profile.email}</dd></div>
            <div><dt className="meta">Instituição</dt><dd style={{ margin: 0 }}>{profile.institution || "-"}</dd></div>
            <div><dt className="meta">Curso</dt><dd style={{ margin: 0 }}>{profile.course || "-"}</dd></div>
            <div><dt className="meta">Disciplinas de interesse</dt><dd style={{ margin: 0 }}>{profile.interests || "-"}</dd></div>
            <div><dt className="meta">Biografia</dt><dd style={{ margin: 0, whiteSpace: "pre-wrap" }}>{profile.bio || "-"}</dd></div>
            <div><dt className="meta">Cadastro</dt><dd style={{ margin: 0 }}>{formatDate(profile.created_at)}</dd></div>
          </dl>
        )}
      </div>
    </div>
  );
}
