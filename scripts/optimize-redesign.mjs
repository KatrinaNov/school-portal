import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const srcDir = path.join(root, "design", "redesign");
const outDir = path.join(root, "public", "media", "redesign");

/**
 * Clean up the Kometka cutout: strip leftover sky halo, white cloud wisps and cool rim
 * from the asteroid, keep only the main connected silhouette and soft anti-alias the edge.
 */
async function cleanKometkaCutout(inputPath) {
  const { data, info } = await sharp(inputPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels } = info;
  const N = W * H;
  const px = (x, y) => {
    const i = (y * W + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  };

  const isBg = (r, g, b, a) => {
    if (a < 40) return true;
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    // bluish sky / haze (brighter/bluer than asteroid shadow or suit)
    if (b >= 100 && b > r + 15 && b >= g + 8) return true;
    // cool white cloud
    if (min > 190 && b >= r - 4 && max - min < 28) return true;
    // cool light haze wisps
    if (min > 130 && b > r + 5 && b >= g - 2 && max < 240) return true;
    // dark purple/blue background bleed on the hair/face edge
    if (b > g + 10 && r > g + 15 && b > 85 && r < 150) return true;
    return false;
  };

  const removed = new Uint8Array(N);
  const stack = [];
  const tryRemove = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = y * W + x;
    if (removed[i]) return;
    const [r, g, b, a] = px(x, y);
    if (!isBg(r, g, b, a)) return;
    removed[i] = 1;
    stack.push([x, y]);
  };
  for (let x = 0; x < W; x++) {
    tryRemove(x, 0);
    tryRemove(x, H - 1);
  }
  for (let y = 0; y < H; y++) {
    tryRemove(0, y);
    tryRemove(W - 1, y);
  }
  while (stack.length) {
    const [x, y] = stack.pop();
    tryRemove(x + 1, y);
    tryRemove(x - 1, y);
    tryRemove(x, y + 1);
    tryRemove(x, y - 1);
  }

  // Keep only the main 8-connected component (drops detached cloud wisps/speckles).
  const label = new Int32Array(N).fill(-1);
  const comps = [];
  for (let start = 0; start < N; start++) {
    if (removed[start] || label[start] !== -1 || data[start * 4 + 3] === 0) continue;
    const id = comps.length;
    let area = 0;
    const q = [start];
    label[start] = id;
    while (q.length) {
      const i = q.pop();
      area++;
      const x = i % W;
      const y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const j = yy * W + xx;
          if (removed[j] || label[j] !== -1 || data[j * 4 + 3] === 0) continue;
          label[j] = id;
          q.push(j);
        }
      }
    }
    comps.push(area);
  }
  let mainId = 0;
  for (let i = 1; i < comps.length; i++) if (comps[i] > comps[mainId]) mainId = i;
  for (let i = 0; i < N; i++) {
    if (!removed[i] && data[i * 4 + 3] > 0 && label[i] !== mainId) removed[i] = 1;
  }

  const alpha = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (removed[i]) continue;
    let a = data[i * 4 + 3];
    if (a < 60) a = 0;
    else if (a < 225) a = Math.min(255, ((a - 60) / (225 - 60)) * 255);
    alpha[i] = a;
  }

  // Drop 1px jagged spikes: a pixel needs at least two non-zero 4-neighbours.
  const cleanedAlpha = new Float32Array(alpha);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (alpha[i] === 0) continue;
      let n = 0;
      if (alpha[i - 1] > 0) n++;
      if (alpha[i + 1] > 0) n++;
      if (alpha[i - W] > 0) n++;
      if (alpha[i + W] > 0) n++;
      if (n < 2) cleanedAlpha[i] = 0;
    }
  }

  // Smooth the silhouette: two passes of a 5x5 Gaussian on alpha, then tighten the ramp.
  // This removes pixel steps left by the background removal along the rock edge.
  const gauss = (src) => {
    const k = [1, 4, 6, 4, 1];
    const tmp = new Float32Array(N);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let sum = 0;
        let wsum = 0;
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= W) continue;
          const w = k[dx + 2];
          sum += src[y * W + xx] * w;
          wsum += w;
        }
        tmp[y * W + x] = sum / wsum;
      }
    }
    const dst = new Float32Array(N);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let sum = 0;
        let wsum = 0;
        for (let dy = -2; dy <= 2; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= H) continue;
          const w = k[dy + 2];
          sum += tmp[yy * W + x] * w;
          wsum += w;
        }
        dst[y * W + x] = sum / wsum;
      }
    }
    return dst;
  };

  let blurred = gauss(gauss(cleanedAlpha));
  for (let i = 0; i < N; i++) {
    blurred[i] = Math.max(0, Math.min(255, (blurred[i] - 46) * 1.5));
  }

  // Bleed edge colors from opaque neighbours to kill any fringe tint.
  const out = Buffer.from(data);
  for (let i = 0; i < N; i++) out[i * 4 + 3] = Math.round(blurred[i]);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (out[i + 3] === 0 || out[i + 3] === 255) continue;
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const j = (yy * W + xx) * 4;
          if (out[j + 3] > 220) {
            r += out[j];
            g += out[j + 1];
            b += out[j + 2];
            n++;
          }
        }
      }
      if (n > 0) {
        out[i] = Math.round(r / n);
        out[i + 1] = Math.round(g / n);
        out[i + 2] = Math.round(b / n);
      }
    }
  }

  return sharp(out, { raw: { width: W, height: H, channels } }).png().toBuffer();
}

/** Remove a near-white background, turning it transparent. */
async function stripWhite(input, threshold = 244) {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  for (let i = 0; i < data.length; i += channels) {
    // distance from pure white; anything close to white becomes transparent
    const minC = Math.min(data[i], data[i + 1], data[i + 2]);
    if (minC >= threshold) {
      data[i + 3] = 0;
    } else if (minC >= threshold - 22) {
      // soften the edge so the cutout does not look jagged
      const t = (minC - (threshold - 22)) / 22;
      data[i + 3] = Math.round(255 * (1 - t) * (data[i + 3] / 255));
    }
  }
  return sharp(data, { raw: { width, height, channels } }).png().toBuffer();
}

async function toWebp(file, out, width, { stripWhiteBg = false, threshold = 244 } = {}) {
  const input = stripWhiteBg
    ? await stripWhite(path.join(srcDir, file), threshold)
    : path.join(srcDir, file);
  await sharp(input)
    .resize({ width })
    .webp({ quality: 84, alphaQuality: 92 })
    .toFile(path.join(outDir, out));
}

async function main() {
  await fs.mkdir(outDir, { recursive: true });

  // Mascot / decor with transparency
  await toWebp("kometka.png", "kometka-640.webp", 640);
  await toWebp("kometka.png", "kometka-320.webp", 320);
  await toWebp("rocket.png", "rocket-480.webp", 480);
  await toWebp("rocket.png", "rocket-240.webp", 240);

  // First screen scene: sky, Kometka, rocket and clouds in one image
  await toWebp("hero-art.jpg", "hero-art.webp", 1280);

  // Full-bleed space background
  await toWebp("space-bg.png", "space-bg.webp", 1200);

  // Wide nebula band for the footer transition (from design/hero-assets)
  await sharp(path.join(root, "design", "hero-assets", "space-footer.png"))
    .resize({ width: 1600 })
    .webp({ quality: 82 })
    .toFile(path.join(outDir, "space-footer.webp"));

  // Split hero (from design/hero-assets): wide cloudy sky background plus separate
  // transparent cutouts of Kometka on the asteroid and the rocket.
  const heroDir = path.join(root, "design", "hero-assets");
  await sharp(path.join(heroDir, "hero-background-airy-clouds-2560x1200.png"))
    .resize({ width: 1920 })
    .webp({ quality: 80 })
    .toFile(path.join(outDir, "hero-bg.webp"));
  const kometkaPng = await cleanKometkaCutout(path.join(heroDir, "kometka-asteroid.png"));
  await sharp(kometkaPng)
    .webp({ quality: 86, alphaQuality: 92 })
    .toFile(path.join(outDir, "hero-kometka.webp"));
  await sharp(path.join(heroDir, "rocket.png"))
    .webp({ quality: 86, alphaQuality: 92 })
    .toFile(path.join(outDir, "hero-rocket.webp"));

  // White cloud transition (keep transparency)
  await toWebp("clouds-gemini.png", "clouds.webp", 1400);

  // New: soft cloud band for the hero-to-content transition (strip white bg).
  await toWebp("clouds-transition.jpg", "clouds-band.webp", 1600, {
    stripWhiteBg: true,
    threshold: 250,
  });

  // Subject icons (uniform: strip any white background, transparent)
  const icons = ["math", "history", "english", "literature", "belarusian", "minecraft"];
  for (const name of icons) {
    await toWebp(`subject-${name}.png`, `subject-${name}.webp`, 240, { stripWhiteBg: true });
  }

  process.stdout.write(`Redesign images written to ${path.relative(root, outDir)}\n`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
