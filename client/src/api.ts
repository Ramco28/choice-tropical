const API_BASE = "/api";

let authToken: string | null = localStorage.getItem("ct_token");

export function setToken(token: string | null) {
  authToken = token;
  if (token) {
    localStorage.setItem("ct_token", token);
  } else {
    localStorage.removeItem("ct_token");
  }
}

export function getToken(): string | null {
  return authToken;
}

interface FetchOptions extends RequestInit {
  skipAuth?: boolean;
}

export async function api(path: string, options: FetchOptions = {}): Promise<any> {
  const { skipAuth, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOptions.headers as Record<string, string>),
  };

  if (!skipAuth && authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...fetchOptions,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data;
}
