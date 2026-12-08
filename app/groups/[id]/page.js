import Link from "next/link";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requestJoinAction } from "@/app/actions/groupActions";
import { createPostAction, deletePostAction, createCommentAction, deleteCommentAction, createMaterialAction, deleteMaterialAction, createSessionAction, deleteSessionAction } from "@/app/actions/contentActions";
import { formatDateTime } from "@/lib/format";
import Form from "@/app/components/Form";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Grupo #${id} - StudyMatch` };
}

export default async function GroupDetailPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const groupId = Number(id);
  if (!groupId) notFound();

  const rows = await query(
    `SELECT g.*, d.name AS discipline_name, u.name AS creator_name,
            (SELECT COUNT(*) FROM group_members gm JOIN users mu ON mu.id = gm.user_id
             WHERE gm.group_id = g.id AND mu.role = 'STUDENT') AS member_count
     FROM study_groups g
     JOIN disciplines d ON d.id = g.discipline_id
     JOIN users u ON u.id = g.creator_id
     WHERE g.id = ? LIMIT 1`,
    [groupId]
  );
  const group = rows[0];
  if (!group) notFound();

  const user = await getCurrentUser();
  const isAdmin = user?.role === "ADMIN";
  const isStudent = user?.role === "STUDENT";
  let myRequest = null;
  let isMember = false;
  if (isStudent) {
    const req = await query("SELECT status FROM membership_requests WHERE group_id=? AND user_id=? LIMIT 1", [groupId, user.id]);
    myRequest = req[0]?.status || null;
    const mem = await query("SELECT id FROM group_members WHERE group_id=? AND user_id=? LIMIT 1", [groupId, user.id]);
    isMember = mem.length > 0;
  }
  // Admin acessa o conteúdo para moderação, mas não é participante do grupo.
  const canManage = isMember || isAdmin;

  const members = await query(
    `SELECT u.id, u.name, u.course FROM group_members gm
     JOIN users u ON u.id = gm.user_id AND u.role = 'STUDENT'
     WHERE gm.group_id=? ORDER BY u.name`,
    [groupId]
  );

  let posts = [];
  let materials = [];
  let sessions = [];
  let commentsByPost = {};
  if (canManage) {
    posts = await query(
      `SELECT p.id, p.content, p.created_at, p.user_id, u.name AS author_name
       FROM posts p JOIN users u ON u.id=p.user_id WHERE p.group_id=? ORDER BY p.created_at DESC`,
      [groupId]
    );
    if (posts.length) {
      const postIds = posts.map((p) => p.id);
      const ph = postIds.map(() => "?").join(",");
      const comments = await query(
        `SELECT c.id, c.post_id, c.content, c.created_at, c.user_id, u.name AS author_name
         FROM comments c JOIN users u ON u.id=c.user_id WHERE c.post_id IN (${ph}) ORDER BY c.created_at ASC`,
        postIds
      );
      for (const c of comments) {
        commentsByPost[c.post_id] = commentsByPost[c.post_id] || [];
        commentsByPost[c.post_id].push(c);
      }
    }
    materials = await query(
      `SELECT m.id, m.title, m.url, m.description, m.created_at, m.user_id, u.name AS author_name
       FROM study_materials m JOIN users u ON u.id=m.user_id WHERE m.group_id=? ORDER BY m.created_at DESC`,
      [groupId]
    );
    sessions = await query(
      `SELECT s.*, u.name AS creator_name FROM study_sessions s JOIN users u ON u.id=s.created_by
       WHERE s.group_id=? ORDER BY s.session_date ASC, s.session_time ASC`,
      [groupId]
    );
  }

  const full = Number(group.member_count) >= Number(group.max_members);

  return (
    <div className="stack">
      <div>
        <p className="muted"><Link href="/groups">← Voltar para grupos</Link></p>
        <h1>{group.name}</h1>
        <p className="muted">{group.discipline_name} · {group.modality} · {group.member_count}/{group.max_members} participantes</p>
      </div>

      {sp?.ok && <div className="success">{sp.ok}</div>}
      {sp?.error && <div className="error">{sp.error}</div>}

      <div className="split">
        <div className="stack">
          <div className="card">
            <h3>Sobre o grupo</h3>
            <p>{group.description}</p>
            {group.objective && <p><strong>Objetivo:</strong> {group.objective}</p>}
            <p><strong>Horários:</strong> {group.schedule_pref || "A combinar"}</p>
            <p><strong>Local/link:</strong> {group.location || "A combinar"}</p>
            <p className="meta">Criado por {group.creator_name}</p>
          </div>

          <div className="card">
            <h3>Participantes ({members.length})</h3>
            {members.length === 0 && <p className="muted">Nenhum participante ainda.</p>}
            <ul>
              {members.map((m) => <li key={m.id}>{m.name} <span className="muted">{m.course ? `— ${m.course}` : ""}</span></li>)}
            </ul>
          </div>
        </div>

        <div className="card">
          <h3>Participação</h3>
          {!user && <p className="muted">Faça <Link href="/login">login</Link> para solicitar participação.</p>}
          {isStudent && !isMember && !myRequest && !full && (
            <Form action={requestJoinAction}>
              <input type="hidden" name="group_id" value={group.id} />
              <p className="muted">Este grupo é público. Para acessar a área interna, solicite participação.</p>
              <button className="btn" type="submit">Solicitar participação</button>
            </Form>
          )}
          {isStudent && !isMember && !myRequest && full && <p className="error">Este grupo atingiu a capacidade máxima.</p>}
          {isStudent && myRequest === "PENDENTE" && <p className="badge warn">Solicitação pendente</p>}
          {isStudent && myRequest === "REJEITADA" && <p className="badge bad">Solicitação rejeitada</p>}
          {isStudent && isMember && <p className="badge ok">Você participa deste grupo</p>}
          {isAdmin && <p className="muted" style={{marginTop:8}}>Administrador: acesso de moderação liberado. Você não aparece como participante.</p>}
        </div>
      </div>

      {!canManage && (
        <div className="card info">
          A área de discussões, materiais e encontros é exclusiva para membros aprovados.
        </div>
      )}

      {canManage && (
        <>
          <div className="card" id="discussoes">
            <h2 className="section-title">Discussões</h2>
            <Form action={createPostAction} style={{ marginBottom: 16 }}>
              <input type="hidden" name="group_id" value={group.id} />
              <label>Nova publicação
                <textarea name="content" placeholder="Compartilhe uma dúvida, dica ou aviso..." required />
              </label>
              <button className="btn" type="submit">Publicar</button>
            </Form>

            <div className="stack">
              {posts.length === 0 && <p className="muted">Nenhuma publicação ainda.</p>}
              {posts.map((p) => (
                <div className="card" key={p.id} style={{ background: "#fafafa" }}>
                  <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ marginBottom: 4 }}><strong>{p.author_name}</strong> <span className="meta">· {formatDateTime(p.created_at)}</span></p>
                      <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{p.content}</p>
                    </div>
                    {(user.id === p.user_id || user.role === "ADMIN") && (
                      <Form action={deletePostAction} style={{ margin: 0 }} confirmMessage="Deseja realmente excluir esta publicação?">
                        <input type="hidden" name="group_id" value={group.id} />
                        <input type="hidden" name="post_id" value={p.id} />
                        <button className="btn danger small icon-btn" type="submit" title="Excluir publicação" aria-label="Excluir publicação" style={{ padding: "6px 8px", lineHeight: 0, flexShrink: 0 }}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3 6h18" />
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                            <line x1="10" x2="10" y1="11" y2="17" />
                            <line x1="14" x2="14" y1="11" y2="17" />
                          </svg>
                        </button>
                      </Form>
                    )}
                  </div>

                  <div style={{ marginTop: 12, paddingLeft: 12, borderLeft: "3px solid #e5e7eb" }}>
                    <p className="muted"><strong>Comentários</strong></p>
                    {(commentsByPost[p.id] || []).map((c) => (
                      <div key={c.id} style={{ marginBottom: 10 }}>
                        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ marginBottom: 4 }}><strong>{c.author_name}</strong> <span className="meta">· {formatDateTime(c.created_at)}</span></p>
                            <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{c.content}</p>
                          </div>
                          {(user.id === c.user_id || user.role === "ADMIN") && (
                            <Form action={deleteCommentAction} style={{ margin: 0 }} confirmMessage="Deseja realmente excluir este comentário?">
                              <input type="hidden" name="group_id" value={group.id} />
                              <input type="hidden" name="comment_id" value={c.id} />
                              <button className="btn danger small icon-btn" type="submit" title="Excluir comentário" aria-label="Excluir comentário" style={{ padding: "6px 8px", lineHeight: 0, flexShrink: 0 }}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="M3 6h18" />
                                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                                  <line x1="10" x2="10" y1="11" y2="17" />
                                  <line x1="14" x2="14" y1="11" y2="17" />
                                </svg>
                              </button>
                            </Form>
                          )}
                        </div>
                      </div>
                    ))}
                    <Form action={createCommentAction} style={{ marginTop: 8 }}>
                      <input type="hidden" name="group_id" value={group.id} />
                      <input type="hidden" name="post_id" value={p.id} />
                      <label>Comentar
                        <input name="content" placeholder="Escreva um comentário..." required />
                      </label>
                      <button className="btn secondary small" type="submit">Comentar</button>
                    </Form>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card" id="materiais">
            <h2 className="section-title">Materiais compartilhados</h2>
            <Form action={createMaterialAction} style={{ marginBottom: 16 }}>
              <input type="hidden" name="group_id" value={group.id} />
              <label>Título *
                <input name="title" required />
              </label>
              <label>Link *
                <input name="url" type="url" required placeholder="https://..." />
              </label>
              <label>Descrição
                <input name="description" />
              </label>
              <button className="btn" type="submit">Compartilhar material</button>
            </Form>
            <div className="stack">
              {materials.length === 0 && <p className="muted">Nenhum material compartilhado.</p>}
              {materials.map((m) => (
                <div key={m.id} className="row" style={{ justifyContent: "space-between", borderBottom: "1px solid #eee", paddingBottom: 8 }}>
                  <div>
                    <a href={m.url} target="_blank" rel="noreferrer"><strong>{m.title}</strong></a>
                    <div className="meta">{m.description} — por {m.author_name}</div>
                  </div>
                  {(user.id === m.user_id || user.role === "ADMIN") && (
                    <Form action={deleteMaterialAction} confirmMessage="Deseja realmente remover este material?">
                      <input type="hidden" name="group_id" value={group.id} />
                      <input type="hidden" name="material_id" value={m.id} />
                      <button className="btn danger small" type="submit">Remover</button>
                    </Form>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="card" id="encontros">
            <h2 className="section-title">Encontros</h2>
            <Form action={createSessionAction} style={{ marginBottom: 16 }}>
              <input type="hidden" name="group_id" value={group.id} />
              <label>Título *
                <input name="title" required />
              </label>
              <label>Descrição
                <input name="description" />
              </label>
              <div className="row">
                <label style={{ flex: 1 }}>Data *
                  <input name="session_date" type="date" required />
                </label>
                <label style={{ flex: 1 }}>Horário *
                  <input name="session_time" type="time" required />
                </label>
              </div>
              <label>Modalidade
                <select name="modality" defaultValue="ONLINE">
                  <option value="ONLINE">Online</option>
                  <option value="PRESENCIAL">Presencial</option>
                </select>
              </label>
              <label>Local / link
                <input name="location" />
              </label>
              <button className="btn" type="submit">Agendar encontro</button>
            </Form>
            <div className="stack">
              {sessions.length === 0 && <p className="muted">Nenhum encontro agendado.</p>}
              {sessions.map((s) => (
                <div key={s.id} className="card" style={{ background: "#fafafa" }}>
                  <p><strong>{s.title}</strong> <span className="badge">{s.modality}</span></p>
                  <p className="meta">{String(s.session_date).slice(0,10)} às {String(s.session_time).slice(0,5)} {s.location ? `· ${s.location}` : ""}</p>
                  {s.description && <p>{s.description}</p>}
                  <p className="meta">Criado por {s.creator_name}</p>
                  {(user.id === s.created_by || user.role === "ADMIN") && (
                    <Form action={deleteSessionAction} confirmMessage="Deseja realmente remover este encontro?">
                      <input type="hidden" name="group_id" value={group.id} />
                      <input type="hidden" name="session_id" value={s.id} />
                      <button className="btn danger small" type="submit">Remover</button>
                    </Form>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
