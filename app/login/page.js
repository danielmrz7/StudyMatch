import Link from "next/link";
import { loginAction } from "@/app/actions/authActions";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Form from "@/app/components/Form";

export const metadata = { title: "Entrar - StudyMatch" };

export default async function LoginPage({ searchParams }) {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const params = await searchParams;
  const error = params?.error;

  return (
    <div className="stack" style={{ maxWidth: 480 }}>
      <h1>Entrar</h1>
      <p className="muted">Acesse sua conta para gerenciar seus grupos e solicitações.</p>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <Form action={loginAction}>
          <label>E-mail
            <input name="email" type="email" required />
          </label>
          <label>Senha
            <input name="password" type="password" required />
          </label>
          <button className="btn" type="submit">Entrar</button>
        </Form>
      </div>
      <p className="muted">Não tem conta? <Link href="/register">Cadastre-se</Link></p>
      <p className="muted">Conta admin de teste: <code>admin@studymatch.com</code> / <code>admin123</code></p>
    </div>
  );
}
