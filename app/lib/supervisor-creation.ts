export type SupervisorFormValues = {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type SupervisorFormErrors = Partial<Record<keyof SupervisorFormValues, string>>;

export type SupervisorCreationPayload = Pick<SupervisorFormValues, "username" | "email" | "password">;

export type SupervisorCreationError =
  | { kind: "unauthenticated"; message: string }
  | { kind: "forbidden"; message: string }
  | { kind: "conflict"; message: string }
  | { kind: "error"; message: string };

const EMAIL_PATTERN = /^[^\s@.]+(?:\.[^\s@.]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

export function validateSupervisorForm(values: SupervisorFormValues): SupervisorFormErrors {
  const username = values.username.trim();
  const email = values.email.trim();
  const errors: SupervisorFormErrors = {};

  if (username.length < 2 || username.length > 80) {
    errors.username = "Le nom d’utilisateur doit contenir entre 2 et 80 caractères.";
  }
  if (email.length > 160) {
    errors.email = "L’adresse e-mail ne doit pas dépasser 160 caractères.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Saisissez une adresse e-mail valide.";
  }
  if (values.password.length < 8 || values.password.length > 100) {
    errors.password = "Le mot de passe doit contenir entre 8 et 100 caractères.";
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Les mots de passe ne correspondent pas.";
  }

  return errors;
}

export function buildSupervisorCreationPayload(values: SupervisorFormValues): SupervisorCreationPayload {
  return {
    username: values.username.trim(),
    email: values.email.trim(),
    password: values.password,
  };
}

export function getSupervisorCreationError(status: number): SupervisorCreationError {
  if (status === 401) {
    return { kind: "unauthenticated", message: "Votre session a expiré. Reconnectez-vous pour continuer." };
  }
  if (status === 403) {
    return { kind: "forbidden", message: "Seuls les superviseurs autorisés peuvent créer un autre compte superviseur." };
  }
  if (status === 409) {
    return { kind: "conflict", message: "Ce nom d’utilisateur ou cette adresse e-mail est déjà utilisé(e)." };
  }
  return { kind: "error", message: "La création du compte superviseur a échoué. Réessayez plus tard." };
}
