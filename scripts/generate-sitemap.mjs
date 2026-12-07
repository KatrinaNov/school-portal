import fs from "node:fs";
import path from "node:path";

const site = (process.env.VITE_SITE_URL || "https://katrinanov.github.io/school-portal/").replace(/\/?$/, "/");
const dist = path.resolve("dist");

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.name === "index.html") acc.push(full);
  }
  return acc;
}

const urls = [];
for (const file of walk(dist)) {
  const html = fs.readFileSync(file, "utf8");
  if (html.includes("noindex")) continue;
  const rel = path.relative(dist, path.dirname(file)).split(path.sep).join("/");
  urls.push(new URL(rel === "" ? "" : `${rel}/`, site).toString());
}

urls.sort();
const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((loc) => `  <url><loc>${loc}</loc></url>`).join("\n")}
</urlset>
`;

fs.writeFileSync(path.join(dist, "sitemap.xml"), body);
console.log(`sitemap.xml: ${urls.length} pages`);
