import { Link, useLocation } from "react-router-dom";
import { paths } from "../../content/paths";
import { assetUrl } from "../../core/site";

export function Footer() {
  const location = useLocation();
  const isHome = location.pathname === paths.home() || location.pathname === "";

  return (
    <footer className="site-footer">
      {isHome && (
        <img
          className="site-footer-bg"
          src={assetUrl("media/redesign/space-footer.webp")}
          alt=""
          aria-hidden="true"
          width={1600}
          height={600}
          decoding="async"
        />
      )}
      <div className="container site-footer-inner">
        <p className="footer-brand">
          <strong>Созвездие тем</strong>
          <svg className="footer-constellation" viewBox="0 0 46 28" aria-hidden="true">
            <path d="M4 18 16 8 28 16 40 6" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="4" cy="18" r="2.2" fill="currentColor" />
            <circle cx="16" cy="8" r="2.2" fill="currentColor" />
            <circle cx="28" cy="16" r="2.2" fill="currentColor" />
            <circle cx="40" cy="6" r="2.2" fill="currentColor" />
          </svg>
        </p>
        <ul className="footer-links">
          <li>
            <Link to={paths.trainers()}>Тренажёры</Link>
          </li>
          <li>
            <Link to={paths.about()}>О проекте</Link>
          </li>
          <li>
            <Link to={paths.privacy()}>Политика конфиденциальности</Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
