import { assertJsonResponse, getBackendUrl } from "./backend-url";

const API_URL = getBackendUrl();

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    const headers = new Headers(options.headers);
    if (typeof FormData !== "undefined" && options.body instanceof FormData) {
      headers.delete("content-type");
    } else if (!headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
    response = await fetch(`${API_URL}${path}`, { ...options, credentials: "include", headers });
  } catch {
    throw new Error("Service backend inaccessible. Vérifiez NEXT_PUBLIC_API_URL et l’état du service API.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new ApiError(response.status, body?.error ? `${response.status}: ${body.error}` : `Erreur API (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  assertJsonResponse(response);
  return response.json() as Promise<T>;
}
