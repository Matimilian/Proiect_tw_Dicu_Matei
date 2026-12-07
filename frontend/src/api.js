// Toate cererile HTTP stau aici; componentele nu apelează fetch direct.
// Resursa temei Beam este "jocuri" (ruta /jocuri din backend/src/app.js).
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

// Etapa 11: token-ul JWT stă în localStorage (simplu; o aplicație reală ar folosi
// un cookie httpOnly, pe care scripturile din pagină nu îl pot citi)
const TOKEN_KEY = "beam_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// AuthProvider înregistrează aici o funcție de ieșire din cont, pentru 401
let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Funcție comună: trimite JSON (și token-ul, dacă există)
// și aruncă eroare dacă răspunsul nu este 2xx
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
    // API-ul propriu răspunde cu { error: "..." }
    const body = await res.json().catch(() => ({}));
    // Token expirat sau invalid pe o rută protejată: ieșire din cont
    if (res.status === 401 && token && !path.startsWith("/auth/")) {
      onUnauthorized();
    }
    throw new Error(body.error || `Eroare server: ${res.status}`);
  }
  // 204 No Content nu are corp
  return res.status === 204 ? null : res.json();
}

// Autentificare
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

// Jocuri
export function fetchJocuri() {
  return request("/jocuri");
}

// Etapa 8: un singur joc, pentru pagina de detaliu (/jocuri/3)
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

// Etapa 10: a doua tabelă, pentru select-ul din formular
export function fetchPlatforme() {
  return request("/platforme");
}
