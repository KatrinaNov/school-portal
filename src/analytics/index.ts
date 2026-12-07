type Ym = ((...args: unknown[]) => void) & { a?: unknown[]; l?: number };
type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    ym?: Ym;
    gtag?: Gtag;
    dataLayer?: unknown[];
  }
}

const YM_ID = import.meta.env.VITE_YM_ID ? Number(import.meta.env.VITE_YM_ID) : 0;
const GA_ID = import.meta.env.VITE_GA_ID || "";

export const analyticsEnabled = import.meta.env.PROD && (YM_ID > 0 || GA_ID !== "");

export type Goal = "class_open" | "quiz_start" | "quiz_finish" | "trainer_start" | "trainer_finish";

let started = false;

function addScript(src: string) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function initYandex() {
  const ym: Ym =
    window.ym ??
    Object.assign(
      function (...args: unknown[]) {
        (ym.a = ym.a || []).push(args);
      },
      { l: Date.now() }
    );
  window.ym = ym;
  addScript("https://mc.yandex.ru/metrika/tag.js");
  ym(YM_ID, "init", { defer: true, clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
}

function initGoogle() {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function (...args: unknown[]) {
    window.dataLayer!.push(args);
  };
  addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`);
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, { send_page_view: false });
}

/** Loads counters after hydration. No-op in development and when no counter id is configured. */
export function initAnalytics() {
  if (!analyticsEnabled || started || typeof window === "undefined") return;
  started = true;
  if (YM_ID) initYandex();
  if (GA_ID) initGoogle();
}

export function trackPageView(url: string) {
  if (!started) return;
  if (YM_ID) window.ym?.(YM_ID, "hit", url, { title: document.title });
  if (GA_ID) window.gtag?.("event", "page_view", { page_location: location.href, page_title: document.title });
}

export function reachGoal(goal: Goal, params: Record<string, string | number> = {}) {
  if (!started) return;
  if (YM_ID) window.ym?.(YM_ID, "reachGoal", goal, params);
  if (GA_ID) window.gtag?.("event", goal, params);
}
