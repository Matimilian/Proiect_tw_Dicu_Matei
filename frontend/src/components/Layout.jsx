import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import styles from "./Layout.module.css";

function temaInitiala() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// NavLink marchează singur pagina curentă
function navClass({ isActive }) {
  return isActive ? `${styles.link} ${styles.active}` : styles.link;
}

// Antetul, navigația și subsolul, scrise o singură dată pentru toate paginile
export default function Layout() {
  const [tema, setTema] = useState(temaInitiala);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function handleTema() {
    const noua = tema === "dark" ? "light" : "dark";
    setTema(noua);
    document.documentElement.dataset.theme = noua;
  }

  return (
    <>
      <header className={styles.navbar}>
        <div className={styles.inner}>
          <span className={styles.logo}>BEAM</span>
          <nav className={styles.nav} data-testid="nav">
            {/* Magazinul e privat: linkul apare doar după autentificare */}
            {user && (
              <NavLink to="/" end className={navClass}>
                MAGAZIN
              </NavLink>
            )}
            <NavLink to="/despre" className={navClass}>
              DESPRE
            </NavLink>
            {user ? (
              <>
                <span className={styles.user}>{user.nume}</span>
                <button className={styles.logout} onClick={handleLogout} data-testid="logout">
                  Ieșire
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navClass}>
                  AUTENTIFICARE
                </NavLink>
                <NavLink to="/register" className={navClass}>
                  CONT NOU
                </NavLink>
              </>
            )}
          </nav>
          <button
            className={styles.themeToggle}
            onClick={handleTema}
            aria-pressed={tema === "dark"}
          >
            {tema === "dark" ? "Mod luminos" : "Mod întunecat"}
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <p>© 2026 Beam Corporation. Proiect Tehnologii Web.</p>
      </footer>
    </>
  );
}
