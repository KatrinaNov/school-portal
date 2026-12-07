import { useEffect } from "react";
import { Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import { initAnalytics, trackPageView } from "../../analytics";
import { legacyTarget } from "../../content/legacyRedirect";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { CookieNotice } from "./CookieNotice";

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    const target = legacyTarget(window.location.pathname, window.location.hash, import.meta.env.BASE_URL);
    if (target) navigate(target, { replace: true });
  }, [location.pathname, location.hash, navigate]);

  useEffect(() => {
    const id = window.setTimeout(() => trackPageView(window.location.href), 0);
    return () => window.clearTimeout(id);
  }, [location.pathname]);

  return (
    <>
      <a className="skip-link" href="#main">
        К содержанию
      </a>
      <Header />
      <main id="main" className="site-main">
        <Outlet />
      </main>
      <Footer />
      <CookieNotice />
      <ScrollRestoration />
    </>
  );
}
