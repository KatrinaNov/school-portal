import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { CLASS_GROUPS } from "../../content/catalog";
import { paths } from "../../content/paths";
import { BrandMark } from "../components/BrandMark";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const navId = useId();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      menuBtn.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const inClasses = CLASS_GROUPS.some((g) => location.pathname.startsWith(paths.group(g)));

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link to={paths.home()} className="logo" aria-label="Созвездие тем, на главную">
          <BrandMark />
          <span className="logo-text">
            Созвездие <span>тем</span>
          </span>
        </Link>

        <nav id={navId} className="site-nav" data-open={menuOpen} aria-label="Основное меню">
          <Link
            to={`${paths.home()}#subjects`}
            className="nav-link"
            aria-current={inClasses ? "page" : undefined}
          >
            Предметы
          </Link>
          <NavLink to={paths.trainers()} className="nav-link">
            Тренажёры
          </NavLink>
          <NavLink to={paths.about()} className="nav-link">
            О проекте
          </NavLink>
        </nav>

        <ThemeToggle />
        <button
          ref={menuBtn}
          type="button"
          className="icon-btn menu-toggle"
          aria-expanded={menuOpen}
          aria-controls={navId}
          aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
    </header>
  );
}
