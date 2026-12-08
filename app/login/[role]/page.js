import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { loginAction } from "@/app/actions/authActions";
import { getCurrentUser } from "@/lib/auth";
import Form from "@/app/components/Form";

// Papéis aceitos na rota dinâmica /login/[role].
const ROLES = {
  aluno: {
    mode: "student",
    badge: "ALUNO",
    title: "Entrar como aluno",
    description: "Acesse sua conta para participar de grupos e acompanhar seus estudos.",
    emailPlaceholder: "voce@exemplo.com",
    passwordPlaceholder: "Sua senha",
    button: "Entrar",
    otherHref: "/login/admin",
    otherPrefix: "É administrador?",
    otherLabel: "Entrar como admin",
  },
  admin: {
    mode: "admin",
    badge: "ADMINISTRADOR",
    title: "Entrar como administrador",
    description: "Acesso restrito para gestão da plataforma.",
    emailPlaceholder: "admin@exemplo.com",
    passwordPlaceholder: "Sua senha",
    button: "Entrar no painel",
    otherHref: "/login/aluno",
    otherPrefix: "É aluno?",
    otherLabel: "Entrar como aluno",
  },
};

export async function generateMetadata({ params }) {
  const { role } = await params;
  const config = ROLES[role];
  return { title: config ? `${config.title} - StudyMatch` : "Entrar - StudyMatch" };
}

export default async function LoginRolePage({ params, searchParams }) {
  const { role } = await params;
  const config = ROLES[role];
  if (!config) notFound();

  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : `/dashboard/${user.id}`);

  const sp = await searchParams;
  const error = sp?.error;

  return (
    <div className="stack" style={{ maxWidth: 480, margin: "24px auto 0" }}>
      <p className="muted" style={{ marginBottom: 0 }}>
        <Link href="/">← Voltar</Link>
      </p>
      <div>
        <p className="muted" style={{ margin: "0 0 6px", fontWeight: 700, letterSpacing: 0.4 }}>{config.badge}</p>
        <h1 style={{ marginTop: 0 }}>{config.title}</h1>
        <p className="muted">{config.description}</p>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <Form action={loginAction}>
          <input type="hidden" name="mode" value={config.mode} />
          <label>E-mail
            <input name="email" type="email" required placeholder={config.emailPlaceholder} />
          </label>
          <label>Senha
            <input name="password" type="password" required placeholder={config.passwordPlaceholder} />
          </label>
          <button className="btn" type="submit">{config.button}</button>
        </Form>
      </div>
      {role === "aluno" && (
        <p className="muted">Não tem conta? <Link href="/register">Cadastre-se</Link></p>
      )}
      <p className="muted">
        {config.otherPrefix} <Link href={config.otherHref}>{config.otherLabel}</Link>
      </p>
      {role === "admin" && (
        <p className="muted">Conta admin de teste: <code>admin@studymatch.com</code> / <code>admin123</code></p>
      )}
    </div>
  );
}
