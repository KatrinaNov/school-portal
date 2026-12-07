const siteUrl = import.meta.env.VITE_SITE_URL.replace(/\/?$/, "/");

export const SITE = {
  name: "Созвездие тем",
  tagline: "Темы, тесты и тренажёры для школьников",
  description:
    "Темы школьной программы, тесты с проверкой и тренажёры для 2, 3, 6 и 7 классов: математика, языки, история. Бесплатно и без регистрации.",
  url: siteUrl,
  locale: "ru_RU",
  ogImage: "media/og-image.jpg",
};

/** Absolute URL for canonical links, Open Graph and JSON-LD. `path` is a router path like `/6-klass/`. */
export function absoluteUrl(path: string): string {
  return new URL(path.replace(/^\//, ""), siteUrl).toString();
}

/** URL of a file from `public/` or copied `data/` media, respecting the base path. */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;
}
