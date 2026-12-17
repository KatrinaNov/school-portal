import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { CLASS_GROUPS, GROUPS, groupHasContent } from "../../content/catalog";
import { paths } from "../../content/paths";
import { assetUrl } from "../../core/site";
import { ThemeToggle } from "./ThemeToggle";

const forAll = GROUPS.find((g) => g.kind === "collection")!;

export function Header() {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [classesOpen, setClassesOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const classesBtn = useRef<HTMLButtonElement>(null);
  const classesWrap = useRef<HTMLDivElement>(null);
  const navId = useId();
  const panelId = useId();

  useEffect(() => {
    setMenuOpen(false);
    setClassesOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen && !classesOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (classesOpen) {
        setClassesOpen(false);
        classesBtn.current?.focus();
      } else {
        setMenuOpen(false);
        menuBtn.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (classesOpen && classesWrap.current && !classesWrap.current.contains(e.target as Node)) {
        setClassesOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [menuOpen, classesOpen]);

  const inClasses = CLASS_GROUPS.some((g) => location.pathname.startsWith(paths.group(g)));

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link to={paths.home()} className="logo" aria-label="Созвездие тем, на главную">
          <img src={assetUrl("media/kometka-face-96.webp")} width={40} height={40} alt="" />
          <span className="logo-text">
            Созвездие <span>тем</span>
          </span>
        </Link>

        <nav id={navId} className="site-nav" data-open={menuOpen} aria-label="Основное меню">
          <div className="nav-classes" ref={classesWrap}>
            <button
              ref={classesBtn}
              type="button"
              className={inClasses ? "nav-disclosure nav-disclosure--active" : "nav-disclosure"}
              aria-expanded={classesOpen}
              aria-controls={panelId}
              onClick={() => setClassesOpen((v) => !v)}
            >
              Классы
              <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="m2 4 4 4 4-4" />
              </svg>
            </button>
            {classesOpen ? (
              <div id={panelId} className="nav-classes-panel">
                <p>Выбери класс</p>
                <ul className="nav-classes-list">
                  {CLASS_GROUPS.filter(groupHasContent).map((g) => (
                    <li key={g.id}>
                      <NavLink to={paths.group(g)} className="chip">
                        {g.name}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <NavLink to={paths.trainers()} className="nav-link">
            Тренажёры
          </NavLink>
          <NavLink to={paths.group(forAll)} className="nav-link">
            Для всех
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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
    </header>
  );
}
