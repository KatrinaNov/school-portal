import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { analyticsEnabled } from "../../analytics";
import { paths } from "../../content/paths";

const KEY = "cookie-notice:ack";

export function CookieNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!analyticsEnabled) return;
    try {
      setVisible(localStorage.getItem(KEY) !== "1");
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* storage may be unavailable */
    }
    setVisible(false);
  };

  return (
    <div className="cookie-notice" role="region" aria-label="Уведомление о cookie">
      <p>
        Сайт использует cookie и Яндекс Метрику, чтобы понимать, какие темы полезны. Подробнее в{" "}
        <Link to={paths.privacy()}>политике конфиденциальности</Link>.
      </p>
      <button type="button" className="btn" onClick={close}>
        Понятно
      </button>
    </div>
  );
}
