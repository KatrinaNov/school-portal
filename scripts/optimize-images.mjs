import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const src = path.join(root, "design", "mascot", "kometka-3d-v3.png");
const outDir = path.join(root, "public", "media");
const iconsDir = path.join(root, "public", "icons");

const NAVY = "#1B2559";
const FACE_CROP = { left: 520, top: 270, width: 490, height: 490 };

async function mascot() {
  for (const w of [320, 640]) {
    await sharp(src)
      .resize({ width: w })
      .webp({ quality: 82, alphaQuality: 90 })
      .toFile(path.join(outDir, `kometka-${w}.webp`));
  }
}

const EMOTIONS = ["celebrating", "thinking", "encouraging"];

async function emotions() {
  for (const name of EMOTIONS) {
    const file = path.join(root, "design", "mascot", `kometka-${name}.png`);
    for (const w of [320, 640]) {
      await sharp(file)
        .resize({ width: w })
        .webp({ quality: 82, alphaQuality: 90 })
        .toFile(path.join(outDir, `kometka-${name}-${w}.webp`));
    }
  }
}

async function icons() {
  const face = await sharp(src).extract(FACE_CROP).png().toBuffer();
  await sharp(face).resize(96).webp({ quality: 85 }).toFile(path.join(outDir, "kometka-face-96.webp"));

  for (const size of [32, 180, 192, 512]) {
    const pad = Math.round(size * 0.08);
    const inner = size - pad * 2;
    const glyph = await sharp(face).resize(inner, inner).png().toBuffer();
    await sharp({ create: { width: size, height: size, channels: 4, background: NAVY } })
      .composite([{ input: glyph, left: pad, top: pad }])
      .png()
      .toFile(path.join(iconsDir, `icon-${size}.png`));
  }
}

async function ogImage() {
  const W = 1200;
  const H = 630;
  const hero = await sharp(src).resize({ height: 560 }).png().toBuffer();
  const heroMeta = await sharp(hero).metadata();
  const text = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <g fill="#FFC845">
        <circle cx="120" cy="120" r="5"/><circle cx="260" cy="90" r="3"/><circle cx="380" cy="150" r="4"/>
      </g>
      <polyline points="120,120 260,90 380,150" fill="none" stroke="#FFC845" stroke-opacity="0.6" stroke-width="2"/>
      <text x="80" y="300" font-family="Unbounded, Verdana, sans-serif" font-size="68" font-weight="700" fill="#FFFFFF">Созвездие</text>
      <text x="80" y="380" font-family="Unbounded, Verdana, sans-serif" font-size="68" font-weight="700" fill="#FFC845">тем</text>
      <text x="80" y="460" font-family="Nunito, Verdana, sans-serif" font-size="32" fill="#DDE3FF">Темы, тесты и тренажёры для школьников</text>
    </svg>`);
  await sharp({ create: { width: W, height: H, channels: 4, background: NAVY } })
    .composite([
      { input: text, left: 0, top: 0 },
      { input: hero, left: W - (heroMeta.width ?? 0) - 40, top: H - (heroMeta.height ?? 0) },
    ])
    .jpeg({ quality: 85 })
    .toFile(path.join(outDir, "og-image.jpg"));
}

await fs.mkdir(outDir, { recursive: true });
await fs.mkdir(iconsDir, { recursive: true });
await mascot();
await emotions();
await icons();
await ogImage();
process.stdout.write("Images written to public/media and public/icons\n");
