import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { createDisciplineAction, deleteDisciplineAction } from "@/app/actions/adminActions";
import Form from "@/app/components/Form";

export const metadata = { title: "Disciplinas - Admin - StudyMatch" };

export default async function AdminDisciplinesPage({ searchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const disciplines = await query("SELECT * FROM disciplines ORDER BY name");

  return (
    <div className="stack">
      <h1>Gerenciar disciplinas</h1>
      <p className="muted">Cadastre, edite ou exclua disciplinas (CRUD completo).</p>
      {sp?.ok && <div className="success">{sp.ok}</div>}
      {sp?.error && <div className="error">{sp.error}</div>}

      <div className="card">
        <h3>Nova disciplina</h3>
        <Form action={createDisciplineAction}>
          <div className="row">
            <label style={{ flex: 2 }}>Nome *
              <input name="name" required />
            </label>
            <label style={{ flex: 1 }}>Código *
              <input name="code" required />
            </label>
          </div>
          <label>Curso
            <input name="course" />
          </label>
          <label>Descrição
            <textarea name="description" />
          </label>
          <button className="btn" type="submit">Cadastrar</button>
        </Form>
      </div>

      <div className="card">
        <h3>Disciplinas cadastradas</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>Código</th><th>Curso</th><th>Descrição</th><th>Ações</th></tr></thead>
            <tbody>
              {disciplines.length === 0 && <tr><td colSpan="5" className="muted">Nenhuma disciplina cadastrada.</td></tr>}
              {disciplines.map((d) => (
                <tr key={d.id}>
                  <td><Link href={`/admin/disciplines/${d.id}`}>{d.name}</Link></td>
                  <td>{d.code}</td>
                  <td>{d.course || "-"}</td>
                  <td>{d.description || "-"}</td>
                  <td>
                    <div className="row">
                      <Link className="btn secondary small" href={`/admin/disciplines/${d.id}`}>Editar</Link>
                      <Form action={deleteDisciplineAction} confirmMessage="Deseja realmente excluir esta disciplina?">
                        <input type="hidden" name="id" value={d.id} />
                        <button className="btn danger small" type="submit">Excluir</button>
                      </Form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
