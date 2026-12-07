import { Head } from "vite-react-ssg";
import { SITE, absoluteUrl } from "../../core/site";

export type Crumb = { name: string; path: string };

type Props = {
  title: string;
  description: string;
  /** Router path of the page, used for canonical and og:url. */
  path: string;
  noindex?: boolean;
  crumbs?: Crumb[];
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  ogType?: "website" | "article";
};

export function Seo({ title, description, path, noindex, crumbs, jsonLd = [], ogType = "website" }: Props) {
  const url = absoluteUrl(path);
  const fullTitle = path === "/" ? `${SITE.name}: ${SITE.tagline.toLowerCase()}` : `${title} | ${SITE.name}`;
  const image = absoluteUrl(SITE.ogImage);

  const ld = jsonLd ? (Array.isArray(jsonLd) ? [...jsonLd] : [jsonLd]) : [];
  if (crumbs && crumbs.length > 0) {
    ld.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: c.name,
        item: absoluteUrl(c.path),
      })),
    });
  }

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex ? <meta name="robots" content="noindex, follow" /> : null}
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={SITE.name} />
      <meta property="og:locale" content={SITE.locale} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />
      {import.meta.env.VITE_YANDEX_VERIFICATION ? (
        <meta name="yandex-verification" content={import.meta.env.VITE_YANDEX_VERIFICATION} />
      ) : null}
      {import.meta.env.VITE_GOOGLE_VERIFICATION ? (
        <meta name="google-site-verification" content={import.meta.env.VITE_GOOGLE_VERIFICATION} />
      ) : null}
      {ld.map((item, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(item)}
        </script>
      ))}
    </Head>
  );
}
