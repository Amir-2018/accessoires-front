"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ApiError, apiFetch } from "../../../lib/api";
import { useRequireRole } from "../../../lib/auth";
import { logout } from "../../../lib/store";
import {
  buildSupervisorCreationPayload,
  getSupervisorCreationError,
  validateSupervisorForm,
  type SupervisorCreationError,
  type SupervisorFormErrors,
} from "../../../lib/supervisor-creation";

type CreatedSupervisorResponse = {
  user: {
    id: string;
    username: string;
    email: string;
    role: "supervisor";
    createdAt: string;
  };
};

type Feedback = {
  kind: "success" | "error";
  message: string;
};

type AccessError = Extract<SupervisorCreationError, { kind: "unauthenticated" | "forbidden" }>;

export default function NewSupervisorPage() {
  const { user, ready } = useRequireRole(["supervisor"]);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<SupervisorFormErrors>({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [accessError, setAccessError] = useState<AccessError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function createSupervisor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setAccessError(null);

    const values = { username, email, password, confirmPassword };
    const errors = validateSupervisorForm(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    setPassword("");
    setConfirmPassword("");

    try {
      const created = await apiFetch<CreatedSupervisorResponse>("/api/auth/supervisors", {
        method: "POST",
        body: JSON.stringify(buildSupervisorCreationPayload(values)),
      });
      setUsername("");
      setEmail("");
      setFeedback({
        kind: "success",
        message: `Le compte superviseur « ${created.user.username} » a été créé avec succès.`,
      });
    } catch (reason) {
      if (reason instanceof ApiError) {
        const apiError = getSupervisorCreationError(reason.status);
        if (apiError.kind === "unauthenticated") {
          logout();
          setAccessError(apiError);
        } else if (apiError.kind === "forbidden") {
          setAccessError(apiError);
        } else {
          setFeedback({ kind: "error", message: apiError.message });
        }
      } else {
        setFeedback({
          kind: "error",
          message: "Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.",
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!ready || !user) {
    return <main className="login-shell"><p role="status">Vérification de votre session superviseur…</p></main>;
  }

  return (
    <main className="app-shell admin-shell admin-sidebar-collapsed supervisor-create-page">
      <header className="topbar supervisor-create-topbar">
        <Link href="/supervisor" className="topbar-brand topbar-brand-link" aria-label="Retour à l’espace superviseur">
          <Image className="brand-logo-nav" src="/logo.jpg" alt="" width={32} height={32} />
          Ouou Accessoires
        </Link>
        <div className="topbar-user">
          <span className="muted-label">Espace superviseur</span>
          <Link className="outline-button" href="/supervisor">Retour</Link>
        </div>
      </header>
      <div className="page-main supervisor-create-main">
        <div className="supervisor-create-content">
          

          {accessError ? (
            <section className="supervisor-create-access" role="alert">
              <p>{accessError.message}</p>
              {accessError.kind === "unauthenticated"
                ? <Link className="dark-button" href="/login">Se connecter</Link>
                : <Link className="dark-button" href="/">Retour à l’accueil</Link>}
            </section>
          ) : (
            <>
              {feedback && (
                <p className={`supervisor-create-feedback ${feedback.kind}`} role={feedback.kind === "success" ? "status" : "alert"}>
                  {feedback.message}
                </p>
              )}
              <form className="panel supervisor-create-form" onSubmit={(event) => void createSupervisor(event)} noValidate>
                <label className="login-field" htmlFor="new-supervisor-username">
                  <span>Nom d’utilisateur</span>
                  <input
                    id="new-supervisor-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    minLength={2}
                    maxLength={80}
                    required
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.username)}
                    aria-describedby={fieldErrors.username ? "new-supervisor-username-error" : undefined}
                  />
                  {fieldErrors.username && <small id="new-supervisor-username-error" className="supervisor-create-field-error">{fieldErrors.username}</small>}
                </label>

                <label className="login-field" htmlFor="new-supervisor-email">
                  <span>Adresse e-mail</span>
                  <input
                    id="new-supervisor-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={160}
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "new-supervisor-email-error" : undefined}
                  />
                  {fieldErrors.email && <small id="new-supervisor-email-error" className="supervisor-create-field-error">{fieldErrors.email}</small>}
                </label>

                <label className="login-field" htmlFor="new-supervisor-password">
                  <span>Mot de passe</span>
                  <input
                    id="new-supervisor-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={100}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? "new-supervisor-password-error" : undefined}
                  />
                  {fieldErrors.password && <small id="new-supervisor-password-error" className="supervisor-create-field-error">{fieldErrors.password}</small>}
                </label>

                <label className="login-field" htmlFor="new-supervisor-confirm-password">
                  <span>Confirmer le mot de passe</span>
                  <input
                    id="new-supervisor-confirm-password"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    maxLength={100}
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                    aria-describedby={fieldErrors.confirmPassword ? "new-supervisor-confirm-password-error" : undefined}
                  />
                  {fieldErrors.confirmPassword && <small id="new-supervisor-confirm-password-error" className="supervisor-create-field-error">{fieldErrors.confirmPassword}</small>}
                </label>

                <p className="muted-label">Le rôle superviseur sera attribué automatiquement par le serveur.</p>
                <div className="supervisor-create-actions">
                  <button className="dark-button" type="submit" disabled={submitting}>
                    {submitting ? "Création en cours…" : "Créer le compte superviseur"}
                  </button>
                  <Link className="outline-button" href="/supervisor">Annuler</Link>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
