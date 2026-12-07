import Link from "next/link";
import { loginAction } from "@/app/actions/authActions";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Form from "@/app/components/Form";

export const metadata = { title: "Entrar como aluno - StudyMatch" };

export default async function StudentLoginPage({ searchParams }) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
  const params = await searchParams;
  const error = params?.error;

  return (
    <div className="stack" style={{ maxWidth: 480, margin: "24px auto 0" }}>
      <p className="muted" style={{ marginBottom: 0 }}>
        <Link href="/login">← Voltar</Link>
      </p>
      <div>
        <p className="muted" style={{ margin: "0 0 6px", fontWeight: 700, letterSpacing: 0.4 }}>ALUNO</p>
        <h1 style={{ marginTop: 0 }}>Entrar como aluno</h1>
        <p className="muted">Acesse sua conta para participar de grupos e acompanhar seus estudos.</p>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <Form action={loginAction}>
          <input type="hidden" name="mode" value="student" />
          <label>E-mail
            <input name="email" type="email" required placeholder="voce@exemplo.com" />
          </label>
          <label>Senha
            <input name="password" type="password" required placeholder="Sua senha" />
          </label>
          <button className="btn" type="submit">Entrar</button>
        </Form>
      </div>
      <p className="muted">Não tem conta? <Link href="/register">Cadastre-se</Link></p>
      <p className="muted">
        É administrador? <Link href="/login/admin">Entrar como admin</Link>
      </p>
    </div>
  );
}
