import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { createGroupAction } from "@/app/actions/groupActions";
import Form from "@/app/components/Form";

export const metadata = { title: "Novo grupo - StudyMatch" };

export default async function NewGroupPage({ searchParams }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const params = await searchParams;
  let disciplines = [];
  try { disciplines = await query("SELECT id, name FROM disciplines ORDER BY name"); } catch { disciplines = []; }

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <h1>Criar grupo de estudo</h1>
      <p className="muted">Preencha as informações para que outros estudantes encontrem seu grupo.</p>
      {params?.error && <div className="error">{params.error}</div>}
      <div className="card">
        <Form action={createGroupAction}>
          <label>Nome do grupo *
            <input name="name" required />
          </label>
          <label>Disciplina *
            <select name="discipline_id" required defaultValue="">
              <option value="" disabled>Selecione</option>
              {disciplines.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label>Descrição *
            <textarea name="description" required />
          </label>
          <label>Objetivo de aprendizagem
            <input name="objective" />
          </label>
          <label>Capacidade máxima *
            <input name="max_members" type="number" min="2" max="100" defaultValue="10" required />
          </label>
          <label>Modalidade *
            <select name="modality" defaultValue="ONLINE">
              <option value="ONLINE">Online</option>
              <option value="PRESENCIAL">Presencial</option>
            </select>
          </label>
          <label>Local / link
            <input name="location" placeholder="Sala, campus ou link da reunião" />
          </label>
          <label>Horários de preferência
            <input name="schedule_pref" placeholder="Ex.: Segundas e quartas, 19h" />
          </label>
          {disciplines.length === 0 && <p className="error">Nenhuma disciplina cadastrada. Peça ao administrador para cadastrar disciplinas.</p>}
          <button className="btn" type="submit">Criar grupo</button>
        </Form>
      </div>
    </div>
  );
}
