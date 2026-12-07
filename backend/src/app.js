import express from "express";
import cors from "cors";
import jocuriRouter from "./routes/jocuri.js";
import platformeRouter from "./routes/platforme.js";
import authRouter from "./routes/auth.js";
import { requireAuth } from "./middleware/auth.js";

const app = express();

// CORS: browserul blochează cererile de pe :5173 către :3001
// dacă serverul nu spune explicit că le permite
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));

// Transformă corpul JSON al cererii în req.body
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Înregistrare, autentificare, utilizatorul curent
app.use("/auth", authRouter);

// Resursa temei Beam (cheia "resource" din tw.json).
// Tot ce e sub /jocuri cere un token valid.
app.use("/jocuri", requireAuth, jocuriRouter);
// A doua tabelă (cheia "categories" din tw.json)
app.use("/platforme", platformeRouter);

// Rută necunoscută
app.use((req, res) => {
  res.status(404).json({ error: "Ruta nu există" });
});

// Tratare centralizată a erorilor (Express 5 trimite aici și erorile async).
// next rămâne în listă: Express recunoaște funcția după cei patru parametri.
app.use((err, req, res, next) => {
  // Cheie străină invalidă, de exemplu platforma_id inexistent
  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({ error: "Platforma nu există" });
  }
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: status === 500 ? "Eroare internă" : err.message });
});

export default app;
