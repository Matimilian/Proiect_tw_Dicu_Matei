# Stage 11: AI log

## Tools
- Claude (Anthropic)

## Conversations
- Implementarea Etapei 11 după ghidul „Autentificare (JWT)”, adaptată pe tema Beam: ruta protejată `/jocuri`, fiecare utilizator își vede doar librăria lui, conturi demo Ana și Bogdan (`@beam.local`).

## Key requests
- Backend: `bcryptjs` și `jsonwebtoken`, `JWT_SECRET` și `JWT_EXPIRES_IN` în `.env.example`, oprirea serverului dacă secretul lipsește sau are sub 32 de caractere.
- `routes/auth.js`: `POST /auth/register` (validare, hash bcrypt cost 10, 409 pentru email folosit), `POST /auth/login` (același mesaj pentru email inexistent și parolă greșită), `GET /auth/me`; hash-ul nu pleacă niciodată spre client.
- `middleware/auth.js` (`requireAuth`), pus în fața lui `/jocuri` în `app.js`; `/platforme` rămâne publică.
- `routes/jocuri.js`: `DEMO_USER_ID` înlocuit peste tot cu `req.user.id`.
- `schema.sql`: doi utilizatori demo cu parola `parola123` salvată ca hash și jocuri diferite pentru fiecare.
- Frontend: token în `api.js` (salvat, trimis automat, ieșire din cont la 401), `AuthContext`, `ProtectedRoute`, `LoginPage`, `RegisterPage`, `AuthForm.module.css`, rute publice și private în `App.jsx`, numele utilizatorului și butonul Ieșire în antet.

## What I learned / what did not work
- Securitatea stă pe server: chiar dacă interfața ascunde ceva, cu curl se poate trimite orice. Id-ul utilizatorului vine doar din token, pentru că semnătura nu poate fi falsificată fără secret; un `user_id` trimis în corp este ignorat.
- Pentru jocul altui utilizator, serverul răspunde 404, nu 403, ca să nu confirme nici măcar că jocul există.
- Conținutul unui JWT se poate citi de oricine (doar e semnat, nu criptat), deci în el nu se pun date secrete.
- bcrypt adaugă singur un salt; la autentificare parola nu se decriptează, ci se compară cu `bcrypt.compare`.
- Token-ul stă în `localStorage`, ceea ce e simplu, dar orice script din pagină îl poate citi; aplicațiile reale folosesc cookie-uri httpOnly.
- La reîncărcarea paginii, `AuthContext` verifică token-ul cu `/auth/me`; cât timp verifică, `ProtectedRoute` afișează „Se verifică sesiunea...”, altfel utilizatorul ar fi trimis la `/login` pentru o clipă.
- După schimbarea datelor demo din `schema.sql` trebuie `docker compose down -v` și `docker compose up -d`, altfel conturile demo nu există.
- Un cont nou vede o listă goală: comportament corect, jocurile existente aparțin conturilor demo.
