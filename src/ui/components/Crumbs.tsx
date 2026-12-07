import { Link } from "react-router-dom";
import type { Crumb } from "../seo/Seo";

export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav className="crumbs" aria-label="Хлебные крошки">
      <ol>
        {items.map((c, i) => (
          <li key={c.path}>
            {i === items.length - 1 ? <span aria-current="page">{c.name}</span> : <Link to={c.path}>{c.name}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
