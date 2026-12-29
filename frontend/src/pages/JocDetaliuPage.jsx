import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import JocForm from "../components/JocForm.jsx";
import { deleteJoc, fetchJoc, fetchPlatforme, updateJoc } from "../api.js";
import { ETICHETE_GEN } from "../constants.js";
import styles from "./JocDetaliuPage.module.css";

export default function JocDetaliuPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [joc, setJoc] = useState(null);
  const [platforme, setPlatforme] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editare, setEditare] = useState(false);

  useEffect(() => {
    let ignore = false;

    Promise.all([fetchJoc(id), fetchPlatforme()])
      .then(([dateJoc, datePlatforme]) => {
        if (!ignore) {
          setJoc(dateJoc);
          setPlatforme(datePlatforme);
          setError(null);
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

  async function handleSave(modificari) {
    const actualizat = await updateJoc(joc.id, modificari);
    setJoc(actualizat);
    setEditare(false);
  }

  async function handleDelete() {
    if (!window.confirm(`Ștergi „${joc.titlu}”?`)) return;
    try {
      await deleteJoc(joc.id);
      navigate("/");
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
