import { useState } from "react";
import { GENURI } from "../constants.js";
import styles from "./JocForm.module.css";

const TITLU_MAX = 100;
const GOL = { titlu: "", gen: "actiune", platforma_id: null, instalat: false };

// Formular controlat, folosit și la adăugare (pagina cu lista),
// și la editare (pagina de detaliu): primește valori inițiale și funcția de salvare.
export default function JocForm({
  platforme = [],
  initial = GOL,
  onSubmit,
  submitLabel = "Adaugă jocul",
  resetDupaSalvare = true,
  arataStatus = false,
}) {
  const [titlu, setTitlu] = useState(initial.titlu);
  const [gen, setGen] = useState(initial.gen);
  const [platformaId, setPlatformaId] = useState(initial.platforma_id);
  const [instalat, setInstalat] = useState(initial.instalat);
  const [eroare, setEroare] = useState("");
  const [trimite, setTrimite] = useState(false);

  function valideaza() {
    const t = titlu.trim();
    if (t === "") return "Titlul jocului este obligatoriu.";
    if (t.length > TITLU_MAX) return `Titlul are maximum ${TITLU_MAX} de caractere.`;
    if (!GENURI.some((g) => g.value === gen)) return "Alege un gen din listă.";
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault(); // oprește reîncărcarea paginii
    const mesaj = valideaza();
    if (mesaj) {
      setEroare(mesaj);
      return;
    }
    setEroare("");
    setTrimite(true);
    try {
      await onSubmit({ titlu: titlu.trim(), gen, platforma_id: platformaId, instalat });
      // se golește doar dacă serverul a confirmat salvarea (și doar la adăugare)
      if (resetDupaSalvare) {
        setTitlu(GOL.titlu);
        setGen(GOL.gen);
        setPlatformaId(GOL.platforma_id);
        setInstalat(GOL.instalat);
      }
    } catch (err) {
      setEroare(err.message);
    } finally {
      setTrimite(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate data-testid="form">
      <label>
        Titlu
        <input
          type="text"
          value={titlu}
          onChange={(e) => setTitlu(e.target.value)}
          placeholder="Ex: Hollow Knight"
          maxLength={TITLU_MAX}
          aria-invalid={Boolean(eroare)}
          data-testid="form-title"
        />
      </label>
      <label>
        Gen
        <select
          value={gen}
          onChange={(e) => setGen(e.target.value)}
          data-testid="form-gen"
        >
          {GENURI.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Platformă
        {/* valorile din select sunt text; se convertesc înapoi în număr sau null */}
        <select
          value={platformaId ?? ""}
          onChange={(e) =>
            setPlatformaId(e.target.value === "" ? null : Number(e.target.value))
          }
          data-testid="form-platforma_id"
        >
          <option value="">Fără platformă</option>
          {platforme.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nume}
            </option>
          ))}
        </select>
      </label>
      {arataStatus && (
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={instalat}
            onChange={(e) => setInstalat(e.target.checked)}
            data-testid="form-instalat"
          />
          Instalat
        </label>
      )}
      {eroare && (
        <p className="error" data-testid="form-error">
          {eroare}
        </p>
      )}
      <button type="submit" className="btn" disabled={trimite} data-testid="form-submit">
        {trimite ? "Se salvează..." : submitLabel}
      </button>
    </form>
  );
}
