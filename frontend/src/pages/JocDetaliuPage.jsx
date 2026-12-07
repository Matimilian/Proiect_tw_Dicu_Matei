import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import JocForm from "../components/JocForm.jsx";
import { deleteJoc, fetchJoc, fetchPlatforme, updateJoc } from "../api.js";
import { ETICHETE_GEN } from "../constants.js";
import styles from "./JocDetaliuPage.module.css";

// Pagina unui singur joc, la adresa /jocuri/:id: afișare, editare și ștergere
export default function JocDetaliuPage() {
  const { id } = useParams(); // text din URL, de exemplu "3"
  const navigate = useNavigate();
  const [joc, setJoc] = useState(null);
  const [platforme, setPlatforme] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editare, setEditare] = useState(false);

  // Se reîncarcă dacă se schimbă id-ul din adresă
  useEffect(() => {
    let ignore = false;

    Promise.all([fetchJoc(id), fetchPlatforme()])
      .then(([dateJoc, datePlatforme]) => {
        if (!ignore) {
          setJoc(dateJoc);
          setPlatforme(datePlatforme);
          setError(null); // o eroare de la un id anterior nu mai este valabilă
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  // „Modifică” din CRUD: PATCH, apoi se afișează ce a întors serverul
  async function handleSave(modificari) {
    const actualizat = await updateJoc(joc.id, modificari);
    setJoc(actualizat);
    setEditare(false);
  }

  async function handleDelete() {
    if (!window.confirm(`Ștergi „${joc.titlu}”?`)) return;
    try {
      await deleteJoc(joc.id);
      navigate("/"); // pagina jocului nu mai există, deci înapoi la magazin
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <p className="info" data-testid="loading">
        Se încarcă jocul...
      </p>
    );
  }

  if (error && !joc) {
    return (
      <section className={`panel ${styles.detail}`}>
        <p className="error" data-testid="error">
          Jocul nu a putut fi încărcat: {error}
        </p>
        <Link to="/">Înapoi la magazin</Link>
      </section>
    );
  }

  return (
    <section className={`panel ${styles.detail}`} data-testid="detail">
      <Link to="/" className={styles.back}>
        ← Înapoi la magazin
      </Link>

      {editare ? (
        <>
          <h2>Editează jocul</h2>
          <JocForm
            platforme={platforme}
            initial={joc}
            onSubmit={handleSave}
            submitLabel="Salvează"
            resetDupaSalvare={false}
            arataStatus
          />
          <button className={styles.cancel} onClick={() => setEditare(false)}>
            Renunță
          </button>
        </>
      ) : (
        <>
          <div className={`${styles.banner} bg-${joc.gen}`}>
            <span>{ETICHETE_GEN[joc.gen]}</span>
          </div>
          <h2 className={!joc.instalat ? styles.done : undefined} data-testid="detail-title">
            {joc.titlu}
          </h2>
          <dl className={styles.fields}>
            <dt>Gen</dt>
            <dd>
              <span className="badge">{ETICHETE_GEN[joc.gen]}</span>
            </dd>
            <dt>Platformă</dt>
            <dd>{joc.platforma_nume ?? "Fără platformă"}</dd>
            <dt>Status</dt>
            <dd>{joc.instalat ? "Instalat, gata de joc" : "Neinstalat"}</dd>
            <dt>Adăugat la</dt>
            <dd>{new Date(joc.created_at).toLocaleString("ro-RO")}</dd>
          </dl>
          {error && (
            <p className="error" data-testid="error">
              {error}
            </p>
          )}
          <div className={styles.actions}>
            <button className="btn" onClick={() => setEditare(true)} data-testid="detail-edit">
              Editează
            </button>
            <button className="btn-danger" onClick={handleDelete} data-testid="detail-delete">
              Șterge
            </button>
          </div>
        </>
      )}
    </section>
  );
}
