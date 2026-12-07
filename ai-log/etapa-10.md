# Stage 10: AI log

## Tools
- Claude (Anthropic)

## Conversations
- Implementarea Etapei 10 după ghidul „Persistență și CRUD complet (MariaDB)”, adaptată pe tema Beam: tabela entității `jocuri`, a doua tabelă `platforme` (ruta `/platforme`), coloana ENUM `gen`, coloana BOOLEAN `instalat`.

## Key requests
- `docker-compose.yml` cu MariaDB 11.4, volumul `db_data`, `schema.sql` montat în `docker-entrypoint-initdb.d` și healthcheck; `.env.example` în rădăcină și un `.gitignore` care exclude `.env`.
- `database/schema.sql`: `users`, `platforme`, `jocuri`, cu chei străine (`ON DELETE CASCADE` spre utilizator, `ON DELETE SET NULL` spre platformă), `ENUM('actiune', 'rpg', 'strategie', 'indie')`, `BOOLEAN`, `SET NAMES utf8mb4` și datele inițiale (patru platforme, un utilizator demo, cele cinci jocuri de până acum).
- Backend: `db.js` cu pool-ul `mysql2`, `server.js` cu `dotenv` și verificarea legăturii cu baza înainte de `listen`, `routes/jocuri.js` rescris pe baza de date (interogarea `SELECT_JOC` cu `LEFT JOIN`, `mapJoc` pentru BOOLEAN, `AND user_id = ?` peste tot), `routes/platforme.js`, `platforma_id` în `valideazaJoc`, eroarea `ER_NO_REFERENCED_ROW_2` transformată în 400.
- Frontend: `fetchPlatforme` în `api.js`, `JocForm` refolosibil (valori inițiale, `onSubmit`, select de platformă, bifa „Instalat” doar la editare), platforma pe card, încărcarea în paralel cu `Promise.all`, pagina de detaliu cu Editează / Renunță / Șterge.
- `tw.json`: `platforma_id` în `sample` și cheia `categories: "platforme"`.

## What I learned / what did not work
- Regula cea mai importantă: valorile utilizatorului nu intră niciodată în textul SQL. Cu `?`, un titlu ca `x'); DROP TABLE jocuri; --` se salvează ca text obișnuit. La PATCH, numele coloanelor vin din cheile validate, nu din ce trimite clientul.
- `schema.sql` rulează doar pe un volum gol; după o modificare a schemei trebuie `docker compose down -v`, apoi `up -d`.
- Există două fișiere `.env` (rădăcină pentru Docker, `backend/.env` pentru server) și valorile `DB_*` trebuie să fie identice, altfel apare `Access denied`.
- MariaDB întoarce `BOOLEAN` ca 0 sau 1, de aceea `mapJoc` îl transformă înapoi în `true` / `false`.
- După `INSERT` se citește jocul din nou cu interogarea cu JOIN, altfel răspunsul nu conține numele platformei.
- Valorile dintr-un `<select>` sunt mereu text: „Fără platformă” (`""`) devine `null`, restul se transformă cu `Number(...)`.
- O platformă inexistentă produce o eroare de cheie străină; fără tratarea ei în `app.js`, clientul ar primi 500 în loc de 400. MariaDB consumă un id și pentru inserarea respinsă.
- Am testat fără Docker: rutele cu curl și interfața în browser, peste o bază de test; pe calculatorul meu trebuie rulat `docker compose up -d` înainte de backend.
