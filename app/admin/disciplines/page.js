import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { createDisciplineAction, updateDisciplineAction, deleteDisciplineAction } from "@/app/actions/adminActions";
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
            <label style={{ flex: 1 }}>CÃ³digo *
              <input name="code" required />
            </label>
          </div>
          <label>Curso
            <input name="course" />
          </label>
          <label>DescriÃ§Ã£o
            <textarea name="description" />
          </label>
          <button className="btn" type="submit">Cadastrar</button>
        </Form>
      </div>

      <div className="card">
        <h3>Disciplinas cadastradas</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>CÃ³digo</th><th>Curso</th><th>DescriÃ§Ã£o</th><th>AÃ§Ãµes</th></tr></thead>
            <tbody>
              {disciplines.length === 0 && <tr><td colSpan="5" className="muted">Nenhuma disciplina cadastrada.</td></tr>}
              {disciplines.map((d) => (
                <tr key={d.id}>
                  <td>
                    <Form action={updateDisciplineAction} id={`upd-${d.id}`}>
                      <input type="hidden" name="id" value={d.id} />
                      <input name="name" defaultValue={d.name} required />
                    </Form>
                  </td>
                  <td><input name="code" form={`upd-${d.id}`} defaultValue={d.code} required /></td>
                  <td><input name="course" form={`upd-${d.id}`} defaultValue={d.course || ""} /></td>
                  <td><input name="description" form={`upd-${d.id}`} defaultValue={d.description || ""} /></td>
                  <td>
                    <div className="row">
                      <button className="btn small" type="submit" form={`upd-${d.id}`}>Salvar</button>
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
