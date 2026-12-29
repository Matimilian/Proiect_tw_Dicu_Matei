export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

const TOKEN_KEY = "beam_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (res.status === 401 && token && !path.startsWith("/auth/")) {
      onUnauthorized();
    }
    throw new Error(body.error || `Eroare server: ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export function login(email, parola) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, parola }),
  });
}

export function register(nume, email, parola) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ nume, email, parola }),
  });
}

export function fetchMe() {
  return request("/auth/me");
}

export function fetchJocuri() {
  return request("/jocuri");
}

export function fetchJoc(id) {
  return request(`/jocuri/${id}`);
}

export function createJoc(joc) {
  return request("/jocuri", { method: "POST", body: JSON.stringify(joc) });
}

export function updateJoc(id, changes) {
  return request(`/jocuri/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteJoc(id) {
  return request(`/jocuri/${id}`, { method: "DELETE" });
}

export function fetchPlatforme() {
  return request("/platforme");
}
