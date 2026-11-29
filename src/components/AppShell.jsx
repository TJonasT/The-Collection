import { Album, House, Swords } from "lucide-react";
import { Link, NavLink } from "react-router-dom";

function navClass({ isActive }) {
  return isActive ? "site-nav-link is-active" : "site-nav-link";
}

export default function AppShell({ children, players = [], storageError }) {
  return (
    <div className="app-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Grand Sumo Selection home">
          <span className="brand-seal" aria-hidden="true">
            大相撲
          </span>
          <span>
            <strong>Grand Sumo</strong>
            <small>Selection</small>
          </span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <NavLink className={navClass} to="/" end>
            <House size={17} /> Home
          </NavLink>
          <NavLink className={navClass} to="/match">
            <Swords size={17} /> Match
          </NavLink>
          {players[0] ? (
            <NavLink className={navClass} to={`/collections/${encodeURIComponent(players[0])}`}>
              <Album size={17} /> Collections
            </NavLink>
          ) : null}
        </nav>
      </header>

      {storageError ? (
        <div className="alert alert-error" role="alert">
          Collection data could not be loaded. Allow local browser storage, or reset the saved data.
        </div>
      ) : null}

      <main>{children}</main>

      <footer className="site-footer">
        <span>AKI BASHO 2026 · 42 RIKISHI</span>
        <span>Private local-first prototype</span>
      </footer>
    </div>
  );
}
