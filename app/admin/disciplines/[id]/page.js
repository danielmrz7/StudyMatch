import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { updateDisciplineAction, deleteDisciplineAction } from "@/app/actions/adminActions";
import Form from "@/app/components/Form";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Disciplina #${id} - Admin - StudyMatch` };
}

export default async function AdminDisciplineDetailPage({ params, searchParams }) {
  await requireAdmin();
  const { id } = await params;
  const disciplineId = Number(id);
  if (!disciplineId) notFound();

  const rows = await query("SELECT * FROM disciplines WHERE id=? LIMIT 1", [disciplineId]);
  const discipline = rows[0];
  if (!discipline) notFound();

  const [groupCount] = await query("SELECT COUNT(*) AS total FROM study_groups WHERE discipline_id=?", [disciplineId]);
  const sp = await searchParams;

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <p className="muted" style={{ marginBottom: 0 }}>
        <Link href="/admin/disciplines">← Voltar para disciplinas</Link>
      </p>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1>{discipline.name}</h1>
          <p className="muted">Código {discipline.code} · {groupCount.total} grupo(s) vinculado(s)</p>
        </div>
        <Link className="btn secondary small" href={`/groups/disciplina/${discipline.id}`}>Ver grupos públicos</Link>
      </div>

      {sp?.ok && <div className="success">{sp.ok}</div>}
      {sp?.error && <div className="error">{sp.error}</div>}

      <div className="card">
        <h3>Editar disciplina</h3>
        <Form action={updateDisciplineAction}>
          <input type="hidden" name="id" value={discipline.id} />
          <div className="row">
            <label style={{ flex: 2 }}>Nome *
              <input name="name" defaultValue={discipline.name} required />
            </label>
            <label style={{ flex: 1 }}>Código *
              <input name="code" defaultValue={discipline.code} required />
            </label>
          </div>
          <label>Curso
            <input name="course" defaultValue={discipline.course || ""} />
          </label>
          <label>Descrição
            <textarea name="description" defaultValue={discipline.description || ""} />
          </label>
          <button className="btn" type="submit">Salvar alterações</button>
        </Form>
        <Form action={deleteDisciplineAction} confirmMessage="Deseja realmente excluir esta disciplina?">
          <input type="hidden" name="id" value={discipline.id} />
          <button className="btn danger" type="submit">Excluir disciplina</button>
        </Form>
      </div>
    </div>
  );
}
