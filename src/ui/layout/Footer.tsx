import { Link } from "react-router-dom";
import { paths } from "../../content/paths";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-inner">
        <p>
          <strong>Созвездие тем</strong>. Темы, тесты и тренажёры без регистрации.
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
