import { readFile, writeFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
import sharp from "sharp";

// Run after the static build so the mockup uses the same illustrations as the home page.
const html = await readFile("dist/index.html", "utf8");
const svgFor = (className) => {
  const match = html.match(new RegExp(`<svg class="${className}"[\\s\\S]*?<\\/svg>`));
  if (!match) throw new Error(`Missing illustration: ${className}`);
  return match[0].replaceAll("var(--home-paper)", "#ffffff");
};
const illustrations = [...html.matchAll(/<svg viewBox="0 0 96 86"[\s\S]*?<\/svg>/g)].map(
  (m) => m[0]
);
if (illustrations.length < 4) throw new Error("Missing subject illustrations");
const art = (kind) => {
  const found = illustrations.find((svg) => svg.includes(`-${kind}-fill`));
  if (!found) throw new Error(`Missing subject art: ${kind}`);
  return found;
};

const place = (svg, x, y, w, h) =>
  svg.replace("<svg ", `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const image = async (file, x, y, w, h) => {
  const png = await sharp(file).png().toBuffer();
  return `<image x="${x}" y="${y}" width="${w}" height="${h}" href="data:image/png;base64,${png.toString("base64")}"/>`;
};
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const text = (x, y, s, size, color, weight = 700, anchor = "start") =>
  `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${esc(s)}</text>`;
const stars = (top, height) =>
  Array.from({ length: 210 }, (_, i) => {
    const x = (i * 197 + 31) % 1440;
    const y = top + ((i * i * 43 + i * 71 + 19) % height);
    const r = i % 13 === 0 ? 2 : i % 4 === 0 ? 1.3 : 0.8;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 5 === 0 ? "#9bdcff" : "#e4dcff"}" opacity="${0.35 + (i % 6) * 0.11}"/>`;
  }).join("") +
  [[84, 105], [623, 118], [748, 252], [1375, 325], [660, 480], [1157, 120]].map(([x, y]) =>
    `<path d="M${x} ${top + y % height - 7}q1 6 8 7q-7 1-8 8q-1-7-8-8q7-1 8-7Z" fill="#c2d5ff" opacity=".8"/>`
  ).join("");
const button = (x, y, w, label, active = false) =>
  `<rect x="${x}" y="${y}" width="${w}" height="48" rx="24" fill="${active ? "#344fc4" : "#edf0ff"}"/>` +
  text(x + w / 2, y + 31, label, 19, active ? "#fff" : "#303e7a", 700, "middle");
const logo = (x, y, dark = false) =>
  `<g transform="translate(${x} ${y})"><circle cx="23" cy="23" r="23" fill="${dark ? "#313b79" : "#3e4c9d"}"/><path d="M23 5Q25 19 41 23Q25 25 23 41Q20 26 5 23Q20 20 23 5Z" fill="#ffc845"/><circle cx="36" cy="10" r="3" fill="#a5d9ff"/></g>` +
  text(x + 58, y + 30, "Созвездие тем", 25, "#fff", 800);

const navy = "#1b2559";
const muted = "#505b7b";
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1850" viewBox="0 0 1440 1850">
<defs>
  <radialGradient id="sky-a" cx="75%" cy="30%" r="80%"><stop stop-color="#49319c"/><stop offset=".5" stop-color="#251653"/><stop offset="1" stop-color="#17113e"/></radialGradient>
  <linearGradient id="sky-b" x2="1" y2="1"><stop stop-color="#17113e"/><stop offset=".55" stop-color="#33206c"/><stop offset="1" stop-color="#17235f"/></linearGradient>
</defs>
<rect width="1440" height="632" fill="url(#sky-a)"/>
${stars(0, 620)}
${logo(95, 24)}
${text(907, 54, "Классы  ▾", 19, "#e1e3ff")}
${text(1030, 54, "Тренажёры", 19, "#e1e3ff")}
${text(1173, 54, "Для всех", 19, "#e1e3ff")}
${text(1282, 54, "О проекте", 19, "#e1e3ff")}
<path d="M95 90H1345" stroke="#a9a7ef" stroke-opacity=".16"/>
${text(105, 163, "✦  ШКОЛЬНЫЙ ПОРТАЛ", 17, "#c9caff", 700)}
${text(100, 242, "Темы, тесты и", 58, "#fff", 800)}
${text(100, 310, "тренажёры", 58, "#ffd269", 800)}
${text(100, 378, "для школьников", 58, "#fff", 800)}
${text(105, 429, "Изучай темы, проверяй себя и открывай", 23, "#e1e3ff", 500)}
${text(105, 459, "новое вместе с Кометкой. Бесплатно.", 23, "#e1e3ff", 500)}
<rect x="105" y="468" width="211" height="51" rx="15" fill="#de9b28"/>
<rect x="105" y="463" width="211" height="51" rx="15" fill="#ffc845"/>
${text(129, 496, "Выбрать класс  →", 20, navy, 800)}
${place(svgFor("rocket-scene"), 727, 91, 620, 460)}
${await image("public/media/kometka-640.webp", 1110, 298, 224, 238)}
${place(svgFor("cloud-transition"), 0, 502, 1440, 130)}
<rect y="632" width="1440" height="488" fill="#fff"/>
${place(svgFor("cloud-puffs"), -24, 522, 210, 96)}
${place(svgFor("cloud-puffs"), 1256, 520, 210, 96)}
<path d="M720 650Q723 662 737 666Q723 669 720 683Q717 669 703 666Q717 662 720 650Z" fill="#ffc845"/>
${text(720, 725, "Предметы по классам", 43, navy, 800, "middle")}
${text(720, 761, "Выбери класс и найди интересующий предмет.", 22, muted, 500, "middle")}
${["2 класс", "3 класс", "6 класс", "7 класс"].map((s, i) => button(501 + i * 111, 785, 101, s, i === 2)).join("")}
${["Математика", "История", "Английский язык", "История Беларуси"]
  .map((s, i) => {
    const x = 285 + i * 290;
    return (
      place(art(["calc", "scroll", "speech", "scroll"][i]), x - 53, 853, 106, 95) +
      text(x, 987, s, 23, navy, 800, "middle") +
      text(x, 1015, "Открыть предмет", 17, muted, 500, "middle")
    );
  })
  .join("")}
${text(720, 1069, "Для любопытных   Тесты для всех →", 19, "#344fc4", 700, "middle")}
<rect y="1120" width="1440" height="730" fill="url(#sky-b)"/>
${stars(1120, 730)}
${place(svgFor("sky-entry"), 0, 1120, 1440, 75)}
${place(svgFor("cloud-window-art"), 0, 1146, 1440, 540)}
<path d="M720 1194Q723 1206 737 1210Q723 1213 720 1227Q717 1213 703 1210Q717 1206 720 1194Z" fill="#ffc845"/>
${text(720, 1272, "Тренажёры", 43, navy, 800, "middle")}
${text(720, 1306, "Пробуй прямо здесь и тренируйся дальше.", 22, muted, 500, "middle")}
${place(art("calc"), 236, 1328, 63, 56)}
${text(311, 1365, "Таблица умножения", 25, navy, 800)}
${place(art("speech"), 773, 1328, 63, 56)}
${text(848, 1365, "Английские слова", 25, navy, 800)}
${text(245, 1400, "Умножение и деление на скорость.", 19, muted, 500)}
${text(785, 1400, "Слова по юнитам и новые планеты.", 19, muted, 500)}
<rect x="245" y="1418" width="440" height="116" rx="19" fill="#eff2ff"/>
<rect x="785" y="1418" width="440" height="116" rx="19" fill="#eff2ff"/>
${text(465, 1455, "7 × 8 = ?", 27, navy, 800, "middle")}
${[54, 56, 63].map((n, i) => `<rect x="${377 + i * 61}" y="1473" width="49" height="42" rx="10" fill="#fff"/>` + text(401 + i * 61, 1501, String(n), 19, navy, 700, "middle")).join("")}
${text(1005, 1452, "борода", 24, navy, 800, "middle")}
<rect x="847" y="1468" width="205" height="44" rx="10" fill="#fff"/>
<rect x="1063" y="1468" width="135" height="44" rx="10" fill="#fff"/>
${text(1130, 1496, "Проверить", 17, navy, 700, "middle")}
${text(245, 1571, "Тренировать умножение →", 19, "#344fc4", 700)}
${text(785, 1571, "Тренировать слова →", 19, "#344fc4", 700)}
${text(720, 1621, "Все тренажёры →", 19, "#344fc4", 700, "middle")}
${logo(95, 1742, true)}
${text(153, 1820, "Темы, тесты и тренажёры без регистрации.", 18, "#dce1ff", 500)}
${text(805, 1790, "Тренажёры     О проекте     Политика конфиденциальности", 17, "#e1e3ff", 700)}
</svg>`;

await writeFile("design/homepage-mockup.svg", svg);
await sharp(Buffer.from(svg)).png().toFile("design/homepage-mockup.png");
