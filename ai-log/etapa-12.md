# Stage 12: AI log

## Tools
- Claude (Anthropic)

## Conversations
- Implementarea Etapei 12 după ghidul „Containerizare (Docker Compose)”, adaptată pe tema Beam: baza `beam`, containerele `beam-db`, `beam-backend`, `beam-frontend`, pagina de detaliu la `/jocuri/:id`.

## Key requests
- `backend/src/server.js`: reîncercarea legăturii cu baza de date (10 încercări, la 3 secunde), în loc de oprire la prima eroare.
- `backend/Dockerfile` (`node:22-alpine`, `npm ci --omit=dev`, utilizatorul `node`) și `backend/.dockerignore`.
- `frontend/Dockerfile` în doi pași (build cu Node, servire cu `nginx:1.27-alpine`), `VITE_API_URL` ca argument de build, `frontend/nginx.conf` cu `try_files` și cache pentru `/assets/`, `frontend/.dockerignore`.
- `docker-compose.yml` cu trei servicii, `depends_on` cu `service_healthy`, `DB_HOST: db`, `CORS_ORIGIN` pe portul 8080, fără portul 3306 publicat.
- `.env.example` din rădăcină cu `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_PORT`, `BACKEND_PORT`.

## What I learned / what did not work
- Codul React rulează în browser, nu în container, deci adresa API-ului este `http://localhost:3001`; `http://backend:3001` ar da `ERR_NAME_NOT_RESOLVED`.
- `import.meta.env.VITE_API_URL` este înlocuit cu text la `npm run build`, de aceea se dă ca `ARG` la build, nu ca variabilă la pornirea containerului.
- Fără `try_files`, nginx caută pe disc un fișier `jocuri/1` și dă 404 la reîncărcare; serverul Vite de dezvoltare făcea asta automat.
- `npm ci` are nevoie de `package-lock.json` sincronizat cu `package.json`, deci ambele lockfile-uri trebuie să fie pe GitHub.
- `${JWT_SECRET:?...}` oprește compose cu un mesaj clar dacă `.env` e vechi, ceea ce e mai bine decât o aplicație pornită cu un secret prestabilit.
- Ordinea din Dockerfile contează: `package*.json` și `npm ci` înaintea codului, ca stratul cu dependențe să rămână în cache.
- Am verificat înainte de commit: `docker compose config` cu `.env.example` (trei servicii) și fără `JWT_SECRET` (eroarea din compose), build-ul frontendului cu adresa API-ului în fișiere, reîncercările backendului cu baza pornită târziu, nginx cu aceeași configurare (reîncărcarea `/jocuri/6` afișează pagina de detaliu), autentificarea de pe 8080 și datele păstrate după repornire.
