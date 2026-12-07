// Toate cererile HTTP stau aici; componentele nu apelează fetch direct.
// Resursa temei Beam este "jocuri" (ruta /jocuri din backend/src/app.js).
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

// Funcție comună: trimite JSON și aruncă eroare dacă răspunsul nu este 2xx
async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (!res.ok) {
    // API-ul propriu răspunde cu { error: "..." }
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Eroare server: ${res.status}`);
  }
  // 204 No Content nu are corp
  return res.status === 204 ? null : res.json();
}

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
