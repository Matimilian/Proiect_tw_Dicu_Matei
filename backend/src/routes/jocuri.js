import { Router } from "express";
import { pool } from "../db.js";
import { parseId, valideazaJoc } from "../validation.js";

const router = Router();

const SELECT_JOC = `
  SELECT j.id, j.titlu, j.instalat, j.gen, j.platforma_id,
         p.nume AS platforma_nume, j.created_at
  FROM jocuri j
  LEFT JOIN platforme p ON p.id = j.platforma_id
`;

function mapJoc(row) {
  return { ...row, instalat: Boolean(row.instalat) };
}

async function getJoc(id, userId) {
  const [rows] = await pool.query(
    `${SELECT_JOC} WHERE j.id = ? AND j.user_id = ?`,
    [id, userId]
  );
  return rows.length ? mapJoc(rows[0]) : null;
}

async function loadJoc(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Id invalid" });
    return null;
  }
  const joc = await getJoc(id, req.user.id);
  if (!joc) {
    res.status(404).json({ error: "Jocul nu există" });
    return null;
  }
  return joc;
}

router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    `${SELECT_JOC} WHERE j.user_id = ? ORDER BY j.instalat ASC, j.created_at DESC, j.id DESC`,
    [req.user.id]
  );
  res.json(rows.map(mapJoc));
});

router.get("/:id", async (req, res) => {
  const joc = await loadJoc(req, res);
  if (joc) res.json(joc);
});

router.post("/", async (req, res) => {
  const { erori, date } = valideazaJoc(req.body ?? {});
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  const [result] = await pool.query(
    `INSERT INTO jocuri (user_id, platforma_id, titlu, instalat, gen)
     VALUES (?, ?, ?, ?, ?)`,
    [req.user.id, date.platforma_id, date.titlu, date.instalat, date.gen]
  );
  res.status(201).json(await getJoc(result.insertId, req.user.id));
});

router.patch("/:id", async (req, res) => {
  const joc = await loadJoc(req, res);
  if (!joc) return;
  const { erori, date } = valideazaJoc(req.body ?? {}, { partial: true });
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  const coloane = Object.keys(date);
  if (coloane.length === 0) {
    return res.status(400).json({ error: "Nimic de actualizat" });
  }
  const set = coloane.map((col) => `${col} = ?`).join(", ");
  await pool.query(
    `UPDATE jocuri SET ${set} WHERE id = ? AND user_id = ?`,
    [...coloane.map((col) => date[col]), joc.id, req.user.id]
  );
  res.json(await getJoc(joc.id, req.user.id));
});

router.delete("/:id", async (req, res) => {
  const joc = await loadJoc(req, res);
  if (!joc) return;
  await pool.query("DELETE FROM jocuri WHERE id = ? AND user_id = ?", [
    joc.id,
    req.user.id,
  ]);
  res.status(204).end();
});

export default router;
