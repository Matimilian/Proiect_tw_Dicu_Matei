# Beam
Magazin digital pentru cumpararea jocurilor, marketplace pentru iteme digitale si workshop pentru moduri. Functioneaza ca un intermediar intre developer si utilizator.

## Data model
| Field | Type | Notes |
| ----------- | ------------ | ------------------------------------ |
| titlu | text | required, nu poate fi gol |
| instalat | boolean | toggled from the list, default false |
| gen | fixed values | actiune, rpg, strategie, indie |

Sample data used across all stages:
1. The Witcher 3: Wild Hunt, instalat, rpg
2. Counter-Strike 2, neinstalat, actiune
3. Stardew Valley, instalat, indie

## Stage 3: Vite and React project
The app now lives in `frontend/`, built with Vite. The data from stage 2 moved into the main component; the list is still printed raw.

## Stage 4: components
The list is rendered from the data, through two components:
`JocList` receives the whole array and renders one card per item.
`JocCard` receives a single item through props and displays it.

## Stage 5: local state and events
The list lives in React state. Checking and deleting work from the page, and the counters in the header follow automatically. A button in the header switches between light and dark mode. Changes are lost on refresh, which is what stage 6 and stage 10 fix.

## Stage 6: data from a mock API
The list of games is served by json-server from `frontend/db.json` (resource `jocuri`, route `/jocuri`). The app fetches it on load with `useEffect` and shows a loading state and an error state. All HTTP requests live in `frontend/src/api.js`; the API address comes from `VITE_API_URL` (see `frontend/.env.example`).

## Stage 7: form and validation
Games can be added from the page, with the form on the left of the list. The form (`JocForm`) is controlled and validated: the title is required and has at most 100 characters, and the genre must be one of the fixed values. Every change (add, toggle, delete) goes to the API first and the list is updated with what the server returns, so all changes survive a refresh. The button is disabled while saving, and the typed text stays in the field if saving fails. `tw.json` and the `data-testid` attributes are the markers for the automated check.

## Stage 8: routing and detail page
Four pages behind React Router: the store with the form and the library (`/`), a detail page for each game at `/jocuri/:id`, an about page (`/despre`) and a 404 page for unknown addresses. The header, navigation, theme button and footer are written once, in `Layout`, and every page is drawn in its `<Outlet />`. The game title in each card is a link to its detail page; the detail page reads the id from the address and asks the server for exactly that game, with an error message and a way back for an id that does not exist. Component styles moved next to their components, in `.module.css` files (CSS Modules); `index.css` keeps only the color variables and the shared classes. The genre values and labels live in `src/constants.js`.

## Stage 9: own backend
json-server is gone. The API is an Express 5 server in `backend/`, with REST routes for `/jocuri` (list, one game, add, change, delete), server side validation and CORS. The title is required and has at most 100 characters, the genre must be one of `actiune`, `rpg`, `strategie`, `indie` (the same values as `frontend/src/constants.js`), and `instalat` must be true or false; anything else the client sends is ignored. Errors always come back as `{ "error": "..." }`, with 400 for bad data and 404 for a game or route that does not exist, and the React app shows that message. Data is still kept in memory and resets on restart.

## Stage 10: MariaDB and full CRUD
Data moved from the server's memory to MariaDB, which runs in Docker (`docker-compose.yml`, image `mariadb:11.4`, a named volume so data survives restarts). `database/schema.sql` creates three tables: `users`, `platforme` (PC, PlayStation, Xbox, Nintendo Switch) and `jocuri`, with foreign keys (`ON DELETE CASCADE` to the user, `ON DELETE SET NULL` to the platform), an `ENUM` for `gen` (same values as `validation.js` and `constants.js`) and a `BOOLEAN` for `instalat`. The backend uses a `mysql2` connection pool, the passwords live in `.env` files that are not on GitHub, the app connects with its own user (not root), and the server checks the database connection before it starts. Every query is parameterized (`?`), and a `LEFT JOIN` brings the platform name with every game. A platform id that does not exist returns 400, not 500. The form is reused for adding and editing; the detail page can now edit and delete a game, so CRUD is complete from the interface.

## Stage 11: authentication
Register and login with passwords stored only as bcrypt hashes and JWT tokens (`/auth/register`, `/auth/login`, `/auth/me`). Every game belongs to a user: the `requireAuth` middleware protects `/jocuri`, and the user id always comes from the token (`req.user.id`), never from the request body, so each user sees only their own library and gets 404 on someone else's game. A wrong email and a wrong password get the same 401 message, a used email gets 409, and the server refuses to start without a `JWT_SECRET` of at least 32 characters. In React, an `AuthContext` keeps the current user, `ProtectedRoute` sends visitors to `/login` and back to the page they asked for, the token is sent automatically by `api.js`, a refresh keeps the session (checked with `/auth/me`) and an expired token logs the user out. Demo accounts: ana@beam.local and bogdan@beam.local, password parola123.

## Stage 12: Docker Compose
The whole app runs with one command: nginx serves the built frontend, Node runs the API, MariaDB keeps the data.
```bash
cp .env.example .env
docker compose up --build
```
App: http://localhost:8080 · API: http://localhost:3001

The backend image (`backend/Dockerfile`, `node:22-alpine`) installs only production dependencies with `npm ci` and runs as the `node` user, not root. The frontend image is built in two steps: Node runs `npm run build`, then only `dist/` is copied into an `nginx:1.27-alpine` image, so the final image has no Node and no dev tools. `frontend/nginx.conf` sends every unknown address to `index.html` (`try_files`), so refreshing `/jocuri/1` shows the detail page instead of a 404. Inside the compose network the backend reaches the database as `db`, but `VITE_API_URL` stays `http://localhost:3001`, because the React code runs in the browser, which does not know the name `backend`; Vite writes the value into the files at build time, so it is a build argument. The backend starts only after the database healthcheck passes and, if the database is still not ready, retries the connection 10 times, 3 seconds apart. Secrets come from `.env` with `${VAR:?message}`, so compose refuses to start and says what is missing. The values in `.env.example` start the app as they are, but they are public test values: change the passwords and `JWT_SECRET` in `.env`.

## How to run
With Docker Desktop running, from a fresh clone:
```bash
cp .env.example .env        # then change the passwords and JWT_SECRET
docker compose up --build   # first run takes a few minutes; app on http://localhost:8080
```
| Command | What it does |
| --- | --- |
| `docker compose up --build` | builds the images and starts everything |
| `docker compose up -d` | starts in the background, without rebuilding |
| `docker compose ps` | state of the three services |
| `docker compose logs -f backend` | follows the backend output |
| `docker compose down` | stops everything, keeps the data |
| `docker compose down -v` | stops and deletes the database, so `database/schema.sql` runs again |

For development, with instant reload, the backend and frontend still run with `npm run dev` (needs Node.js). The database port is no longer published, so first uncomment the `ports` lines of the `db` service in `docker-compose.yml`, then:
```bash
docker compose up -d db                                            # only MariaDB
cd backend && cp .env.example .env && npm install && npm run dev   # terminal 1, http://localhost:3001/health
cd frontend && npm install && npm run dev                          # terminal 2, http://localhost:5173
```
The `DB_*` values in `backend/.env` must match the ones in the root `.env`, and `JWT_SECRET` gets a new random value: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

Looking at the data without installing a client:
```bash
docker compose exec db mariadb -u beam -p beam -t -e "SELECT j.id, j.titlu, j.instalat, j.gen, p.nume AS platforma FROM jocuri j LEFT JOIN platforme p ON p.id = j.platforma_id"
```

Testing the API without the interface (Git Bash):
```bash
TOKEN=$(curl -s -X POST localhost:3001/auth/login -H "Content-Type: application/json" \
  -d '{"email":"ana@beam.local","parola":"parola123"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0)).token")
A="Authorization: Bearer $TOKEN"
curl -s -w ' -> %{http_code}\n' localhost:3001/jocuri                     # 401, no token
curl -s -w ' -> %{http_code}\n' -H "$A" localhost:3001/jocuri             # only Ana's games
curl -s -w ' -> %{http_code}\n' -H "$A" localhost:3001/jocuri/4           # Bogdan's game: 404
curl -s -w ' -> %{http_code}\n' localhost:3001/platforme
curl -s -w ' -> %{http_code}\n' -X POST localhost:3001/jocuri -H "$A" -H "Content-Type: application/json" -d '{"titlu":"Hades","gen":"indie","platforma_id":1}'
curl -s -w ' -> %{http_code}\n' -X POST localhost:3001/jocuri -H "$A" -H "Content-Type: application/json" -d '{"titlu":"Lab","platforma_id":99}'
curl -s -w ' -> %{http_code}\n' -X POST localhost:3001/jocuri -H "$A" -H "Content-Type: application/json" -d "{\"titlu\":\"x'); DROP TABLE jocuri; --\"}"
curl -s -w ' -> %{http_code}\n' -X POST localhost:3001/auth/login -H "Content-Type: application/json" -d '{"email":"ana@beam.local","parola":"gresita"}'
curl -s -w ' -> %{http_code}\n' -X POST localhost:3001/auth/register -H "Content-Type: application/json" -d '{"nume":"Maria","email":"maria@beam.local","parola":"secreta123"}'
docker compose exec db mariadb -u beam -p beam -t -e "SELECT id, email, parola_hash FROM users"
```

## Status
- [x] Stage 1: static mockup
- [x] Stage 2: data logic in JavaScript
- [x] Stage 3: Vite and React project
- [x] Stage 4: components rendered from data
- [x] Stage 5: local state and events
- [x] Stage 6: data from a mock API
- [x] Stage 7: form and validation
- [x] Stage 8: routing and detail page
- [x] Stage 9: own backend with Express
- [x] Stage 10: MariaDB and full CRUD
- [x] Stage 11: authentication with JWT
- [x] Stage 12: Docker Compose
- [ ] Stage 13: final presentation

## Stage 2 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S2-R1 | JS file linked, logs on page load | `mockup/index.html` | open page, F12 |
| S2-R2 | 3+ items with id, name, state, tag | `mockup/jocuri.js` | read |
| S2-R3 | list, count, search, add, toggle, delete | `mockup/jocuri.js` | console output |
| S2-R4 | add rejects empty name and invalid tag | `mockup/jocuri.js` | last 2 console lines |
| S2-R5 | original array unchanged after add | `mockup/jocuri.js` | console line |
| S2-R6 | README Stage 2 section + AI log | `README.md`, `ai-log/etapa-02.md` | read |
| S2-R7 | commit "Stage 2" pushed | GitHub Commit History | commit history |

## Stage 3 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S3-R1 | npm run dev starts without errors | `frontend/package.json` | npm install, npm run dev |
| S3-R2 | app name and counter computed from data | `frontend/src/App.jsx#L34-L62` | edit data, save |
| S3-R3 | data from README, not from the example | `frontend/src/App.jsx#L4-L8` | compare with README |
| S3-R4 | stage 1 styles reused | `frontend/src/App.css` | look at the page |
| S3-R5 | node_modules ignored, build passes | `frontend/.gitignore` | npm run build |
| S3-R6 | README Stage 3 section + AI log | `README.md`, `ai-log/etapa-03.md` | read |
| S3-R7 | commit "Stage 3" pushed | GitHub Commit History | commit history |

## Stage 4 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S4-R1 | 2+ components in src/components/ | `frontend/src/components/` | open folder |
| S4-R2 | card receives data through props | `frontend/src/components/JocCard.jsx#L8-L39` | read |
| S4-R3 | map + key={id}, no console warnings | `frontend/src/components/JocList.jsx#L13-L23` | F12, Console |
| S4-R4 | message for empty list | `frontend/src/components/JocList.jsx#L4-L10` | set array to [] |
| S4-R5 | state changes the card look | `frontend/src/components/JocCard.jsx#L9-L11` | toggle a done flag |
| S4-R6 | README Stage 4 section + AI log | `README.md`, `ai-log/etapa-04.md` | read |
| S4-R7 | commit "Stage 4" pushed | GitHub Commit History | commit history |

## Stage 5 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S5-R1 | list kept in useState, in App | `frontend/src/App.jsx#L15` | read |
| S5-R2 | toggling changes state and card look | `frontend/src/App.jsx#L18-L22`, `frontend/src/components/JocCard.jsx#L15-L20` | click a checkbox |
| S5-R3 | delete removes the item | `frontend/src/App.jsx#L24-L26`, `frontend/src/components/JocCard.jsx#L29-L36` | click Delete |
| S5-R4 | header counter derived, not in state | `frontend/src/App.jsx#L34` | toggle, watch header |
| S5-R5 | immutable updates (no push, splice, assignment) | `frontend/src/App.jsx#L18-L26` | read |
| S5-R6 | light/dark toggle: state + data-theme on html | `frontend/src/App.jsx#L16-L32`, `frontend/src/App.css#L25-L56` | click the button, both system themes |
| S5-R7 | no console warnings; README + AI log | `README.md`, `ai-log/etapa-05.md` | F12, Console |
| S5-R8 | commit "Stage 5" pushed | GitHub Commit History | commit history |

## Stage 6 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S6-R1 | npm run api starts, route shows JSON | [package.json#L8](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/d6ff3b07b1d3c12f05572b0aa3986a91762265f3/frontend/package.json#L8), [db.json](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/d6ff3b07b1d3c12f05572b0aa3986a91762265f3/frontend/db.json) | open http://localhost:3001/jocuri |
| S6-R2 | data no longer in React code | [App.jsx#L11](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/d6ff3b07b1d3c12f05572b0aa3986a91762265f3/frontend/src/App.jsx#L11) (`useState([])`) | read |
| S6-R3 | loading message while waiting | [App.jsx#L92](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/d6ff3b07b1d3c12f05572b0aa3986a91762265f3/frontend/src/App.jsx#L92) | `npx json-server --watch db.json --port 3001 --delay 4000` |
| S6-R4 | error message when API is down | [App.jsx#L93-L97](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/d6ff3b07b1d3c12f05572b0aa3986a91762265f3/frontend/src/App.jsx#L93-L97) | stop npm run api, refresh |
| S6-R5 | fetch only in api.js, URL from env | [api.js#L3-L11](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/d6ff3b07b1d3c12f05572b0aa3986a91762265f3/frontend/src/api.js#L3-L11), [.env.example](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/d6ff3b07b1d3c12f05572b0aa3986a91762265f3/frontend/.env.example) | search for fetch |
| S6-R6 | README Stage 6 section + AI log | [README.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/d6ff3b07b1d3c12f05572b0aa3986a91762265f3/README.md), [ai-log/etapa-06.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/d6ff3b07b1d3c12f05572b0aa3986a91762265f3/ai-log/etapa-06.md) | read |
| S6-R7 | commit "Stage 6" pushed | [Stage 6: data from a mock API](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/commit/d6ff3b07b1d3c12f05572b0aa3986a91762265f3) | commit history |

## Stage 7 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S7-R1 | controlled form: value + onChange on every field | [JocForm.jsx#L54-L66](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/components/JocForm.jsx#L54-L66) | read |
| S7-R2 | empty title shows an error, nothing is sent | [JocForm.jsx#L19-L25](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/components/JocForm.jsx#L19-L25) (`valideaza`) | submit empty, watch Network |
| S7-R3 | added item shows in the list and survives refresh | [App.jsx#L40-L43](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/App.jsx#L40-L43) (`handleAdd`), [api.js#L22-L24](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/api.js#L22-L24) | add, refresh |
| S7-R4 | toggle and delete survive refresh | [App.jsx#L45-L64](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/App.jsx#L45-L64), [api.js#L26-L35](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/api.js#L26-L35) | toggle/delete, refresh |
| S7-R5 | button disabled while sending, form cleared only on success | [JocForm.jsx#L27-L46](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/components/JocForm.jsx#L27-L46), [JocForm.jsx#L81](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/components/JocForm.jsx#L81) | `--delay 3000`; stop API and submit |
| S7-R6 | tw.json and the data-testid attributes from table 7.3 | [tw.json](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/tw.json), [JocCard.jsx#L14-L35](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/components/JocCard.jsx#L14-L35), [JocList.jsx#L6](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/components/JocList.jsx#L6), [JocForm.jsx#L49-L81](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/components/JocForm.jsx#L49-L81), [App.jsx#L120-L125](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/frontend/src/App.jsx#L120-L125) | querySelectorAll in the console |
| S7-R7 | README Stage 7 section + AI log | [README.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/README.md), [ai-log/etapa-07.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/daf189664f3a9584550e81e6e7bf13dce3828eff/ai-log/etapa-07.md) | read |
| S7-R8 | commit "Stage 7" pushed | [Stage 7: form and validation](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/commit/daf189664f3a9584550e81e6e7bf13dce3828eff) | commit history |

## Stage 8 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S8-R1 | header navigation changes page without reload | [App.jsx#L12-L19](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/App.jsx#L12-L19), [Layout.jsx#L29-L48](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/components/Layout.jsx#L29-L48) | click links, watch Network |
| S8-R2 | click on an item opens its detail page | [JocCard.jsx#L25-L27](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/components/JocCard.jsx#L25-L27), [JocDetaliuPage.jsx](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/pages/JocDetaliuPage.jsx), [api.js#L23-L25](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/api.js#L23-L25) | click a title |
| S8-R3 | refresh on the detail URL works; missing id shows an error | [JocDetaliuPage.jsx#L9-L54](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/pages/JocDetaliuPage.jsx#L9-L54) | refresh /jocuri/1, open /jocuri/999 |
| S8-R4 | unknown URL shows the app 404 page | [App.jsx#L17](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/App.jsx#L17) (`path="*"`), [NotFoundPage.jsx](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/pages/NotFoundPage.jsx) | open /ceva |
| S8-R5 | each component has its .module.css; index.css only shared styles | [src/components](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/tree/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/components), [src/pages](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/tree/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/pages), [index.css](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/index.css) | read |
| S8-R6 | data-testid attributes from tables 7.3 and 8.2; detail route /jocuri/:id | [Layout.jsx#L29](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/components/Layout.jsx#L29), [JocCard.jsx#L13-L38](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/components/JocCard.jsx#L13-L38), [JocDetaliuPage.jsx#L39-L64](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/pages/JocDetaliuPage.jsx#L39-L64), [NotFoundPage.jsx#L7](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/pages/NotFoundPage.jsx#L7), [App.jsx#L15](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/frontend/src/App.jsx#L15), [tw.json](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/tw.json) | querySelector in the console |
| S8-R7 | README Stage 8 section + AI log | [README.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/README.md), [ai-log/etapa-08.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/def8122f5329b11b5f0a09faf8c8af88a594d9eb/ai-log/etapa-08.md) | read |
| S8-R8 | commit "Stage 8" pushed | [Stage 8: routing and detail page](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/commit/def8122f5329b11b5f0a09faf8c8af88a594d9eb) | commit history |

## Stage 9 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S9-R1 | npm run dev in backend/ starts the API on 3001 | [backend/package.json#L7-L10](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/backend/package.json#L7-L10), [server.js#L3-L7](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/backend/src/server.js#L3-L7) | run it, open http://localhost:3001/health |
| S9-R2 | all five routes answer with the right codes | [routes/jocuri.js#L16-L71](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/backend/src/routes/jocuri.js#L16-L71), [app.js#L19](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/backend/src/app.js#L19) | curl commands from README |
| S9-R3 | invalid data returns 400 with a clear message | [validation.js#L7-L41](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/backend/src/validation.js#L7-L41), [routes/jocuri.js#L43-L47](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/backend/src/routes/jocuri.js#L43-L47) | POST with empty title |
| S9-R4 | React app works with json-server removed | [frontend/package.json](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/frontend/package.json), [api.js#L11-L15](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/frontend/src/api.js#L11-L15) | stop everything but backend |
| S9-R5 | no CORS errors in the browser console | [app.js#L9](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/backend/src/app.js#L9) (cors), [.env.example](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/backend/.env.example) | open console |
| S9-R6 | README Stage 9 section + AI log | [README.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/README.md), [ai-log/etapa-09.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/f9e3e21db5d8e7005d7a84a9039375ca15403075/ai-log/etapa-09.md) | read |
| S9-R7 | commit "Stage 9" pushed | [Stage 9: own backend with Express](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/commit/f9e3e21db5d8e7005d7a84a9039375ca15403075) | commit history |

## Stage 10 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S10-R1 | three tables with primary and foreign keys | [database/schema.sql#L18-L45](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/database/schema.sql#L18-L45) | read; `SHOW TABLES` in the container |
| S10-R2 | data survives server and container restart | [docker-compose.yml#L17-L21](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/docker-compose.yml#L17-L21) (volume `db_data`) | restart, refresh |
| S10-R3 | list shows the platform name via JOIN | [routes/jocuri.js#L11-L16](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/backend/src/routes/jocuri.js#L11-L16) (`SELECT_JOC`), [JocCard.jsx#L30-L32](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/frontend/src/components/JocCard.jsx#L30-L32) | open the list |
| S10-R4 | add, edit, toggle, delete from the UI | [JocDetaliuPage.jsx#L43-L56](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/frontend/src/pages/JocDetaliuPage.jsx#L43-L56), [JocDetaliuPage.jsx#L84-L134](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/frontend/src/pages/JocDetaliuPage.jsx#L84-L134), [JocForm.jsx](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/frontend/src/components/JocForm.jsx) | try each |
| S10-R5 | no SQL built from client values | [routes/jocuri.js](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/backend/src/routes/jocuri.js) (all queries use `?`) | search for `${` in queries |
| S10-R6 | .env not on GitHub, app user is not root | [.gitignore](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/.gitignore), [backend/.env.example](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/backend/.env.example), [.env.example](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/.env.example) | repo file list |
| S10-R7 | compose up starts the DB, down -v resets it | [docker-compose.yml](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/docker-compose.yml), [schema.sql#L46-L58](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/database/schema.sql#L46-L58) (test data) | run both |
| S10-R8 | README Stage 10 section + AI log | [README.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/README.md), [ai-log/etapa-10.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/858d20c5c081668b55ea3fc702b059d98fbb5a74/ai-log/etapa-10.md) | read |
| S10-R9 | commit "Stage 10" pushed | [Stage 10: MariaDB and full CRUD](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/commit/858d20c5c081668b55ea3fc702b059d98fbb5a74) | commit history |

## Stage 11 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S11-R1 | register creates an account; password stored only as a bcrypt hash | [routes/auth.js#L27-L55](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/backend/src/routes/auth.js#L27-L55) | `SELECT parola_hash FROM users` |
| S11-R2 | wrong login returns 401 with a message that does not say what was wrong | [routes/auth.js#L58-L73](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/backend/src/routes/auth.js#L58-L73) | wrong password, unknown email |
| S11-R3 | protected route returns 401 without token | [app.js#L26](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/backend/src/app.js#L26), [middleware/auth.js](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/backend/src/middleware/auth.js) | curl without header |
| S11-R4 | two users see different lists | [routes/jocuri.js#L46-L53](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/backend/src/routes/jocuri.js#L46-L53) (`req.user.id`) | log in as Ana, then Bogdan |
| S11-R5 | another user's item gives 404 on read, update and delete | [routes/jocuri.js#L31-L44](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/backend/src/routes/jocuri.js#L31-L44) (`loadJoc`) | curl with Ana's token on Bogdan's id (4) |
| S11-R6 | user_id comes only from req.user.id | [routes/jocuri.js](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/backend/src/routes/jocuri.js) | search for `DEMO_USER_ID`, `req.body.user_id` |
| S11-R7 | refresh keeps the session, logout closes it | [AuthContext.jsx#L12-L26](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/frontend/src/auth/AuthContext.jsx#L12-L26), [Layout.jsx#L50](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/frontend/src/components/Layout.jsx#L50) | refresh, then Ieșire |
| S11-R8 | README Stage 11 section + AI log | [README.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/README.md), [ai-log/etapa-11.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/41f3e0928ff027ad710b9f96210ab946f4253eb1/ai-log/etapa-11.md) | read |
| S11-R9 | commit "Stage 11" pushed | [Stage 11: authentication with JWT](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/commit/41f3e0928ff027ad710b9f96210ab946f4253eb1) | commit history |

## Stage 12 Checklist
| ID | Requirement | Where (permalink) | How to check |
| --- | --- | --- | --- |
| S12-R1 | on a clean clone, `compose up --build` starts all three services | [docker-compose.yml](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/docker-compose.yml), [backend/Dockerfile](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/backend/Dockerfile), [frontend/Dockerfile](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/frontend/Dockerfile) | clone, `cp .env.example .env`, `docker compose up --build`, `docker compose ps` |
| S12-R2 | app opens on 8080 and login works | [docker-compose.yml#L38](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/docker-compose.yml#L38) (`CORS_ORIGIN`), [docker-compose.yml#L57](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/docker-compose.yml#L57) (`VITE_API_URL`) | open localhost:8080, log in as ana@beam.local |
| S12-R3 | refresh on a detail page is not a 404 | [frontend/nginx.conf#L9](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/frontend/nginx.conf#L9) (`try_files`) | open a game, refresh `/jocuri/1` |
| S12-R4 | data survives compose down + up | [docker-compose.yml#L21](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/docker-compose.yml#L21), [#L65-L66](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/docker-compose.yml#L65-L66) (`db_data`) | add a game, `docker compose down`, `docker compose up -d`, check |
| S12-R5 | `.env.example` in the repo, `.env` not | [.env.example](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/.env.example), [.gitignore#L2](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/.gitignore#L2) | repo file list |
| S12-R6 | `package-lock.json` committed for both projects | [backend/package-lock.json](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/backend/package-lock.json), [frontend/package-lock.json](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/frontend/package-lock.json) | repo file list |
| S12-R7 | README Stage 12 section + AI log | [README.md#L45-L54](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/README.md#L45-L54), [ai-log/etapa-12.md](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/blob/24ea0c410b191ebc89febd511421d7e4d22470fb/ai-log/etapa-12.md) | read |
| S12-R8 | commit "Stage 12" pushed | [Stage 12: Docker Compose](https://github.com/Matimilian/Proiect_tw_Dicu_Matei/commit/24ea0c410b191ebc89febd511421d7e4d22470fb) | commit history |

# Stage 1: AI log
## Tools
- Gemini
## Conversations
- Crearea layout-ului inițial pentru magazinul de jocuri.
## Key requests
- Modificarea unui șablon HTML/CSS pentru a se potrivi cu tema platformei Beam.
## What I learned / what did not work
I learned how to properly use github. What did not work but was a really easy debug was about the README. It didn't show properly on github, apparently i didn't save it in vscod so ofc it showed nothing.