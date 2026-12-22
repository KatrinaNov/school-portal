import { Buffer } from "node:buffer";
import sharp from "sharp";

const dir = "design/hero-assets";
const width = 2560,
  height = 1200;
const reference = await sharp("design/combined-mockup.png")
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const clamp = (x) => Math.max(0, Math.min(1, x));
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function boundary(x) {
  const points =
    x >= 1065
      ? [
          [1065, 510],
          [1100, 495],
          [1124, 481],
        ]
      : [
          [0, 487],
          [50, 505],
          [100, 539],
          [150, 550],
          [200, 560],
          [250, 578],
          [300, 590],
          [350, 603],
          [400, 612],
          [470, 629],
          [480, 633],
        ];
  for (let i = 1; i < points.length; i++) {
    if (x <= points[i][0]) {
      const [a, ya] = points[i - 1],
        [b, yb] = points[i];
      return ya + ((yb - ya) * (x - a)) / (b - a);
    }
  }
  return points.at(-1)[1];
}

// Recover the pale cloud light from the reference sky, keeping its soft edges.
const sw = reference.info.width,
  tw = 1125,
  top = 480,
  rows = 171;
const matte = new Float32Array(tw * rows * 4);
for (let y = 0; y < rows; y++) {
  for (let x = 0; x < tw; x++) {
    if (x > 480 && x < 1065) continue;
    const s = ((top + y) * sw + x) * 3,
      d = (y * tw + x) * 4;
    const r = reference.data[s],
      g = reference.data[s + 1],
      b = reference.data[s + 2];
    const skyR = x >= 1065 ? 63 : 85 - 34 * smooth(260, 480, x);
    const sky = [skyR, skyR + 19, skyR + 62];
    const raw = clamp((r - skyR) / (224 - skyR));
    const uiMask = x <= 480 ? 1 - smooth(46, 68, x) * (1 - smooth(511, 522, top + y)) : 1;
    let alpha =
      raw * smooth(0.035, 0.18, raw) * uiMask * smooth(boundary(x) - 15, boundary(x) + 10, top + y);
    // Strongly blue sky contributes very little cloud light.
    alpha *= 1 - 0.7 * smooth(55, 105, b - r);
    if (alpha < 0.015) alpha = 0;
    for (let c = 0; c < 3; c++) {
      const value = reference.data[s + c];
      matte[d + c] = alpha
        ? Math.max(0, Math.min(255, (value - sky[c] * (1 - alpha)) / alpha))
        : 230;
    }
    matte[d + 3] = alpha;
  }
}
// A small neighborhood filter removes isolated stars from the cloud matte.
const softened = new Float32Array(matte);
for (let y = 1; y < rows - 1; y++) {
  for (let x = 1; x < tw - 1; x++) {
    const i = (y * tw + x) * 4;
    let sum = 0,
      least = 1;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const a = matte[((y + dy) * tw + x + dx) * 4 + 3];
        sum += a;
        least = Math.min(least, a);
      }
    }
    softened[i + 3] = Math.min(matte[i + 3], (sum / 9) * 0.72 + least * 0.28);
  }
}
function sample(x, y, c) {
  const sx = Math.max(0, Math.min(tw - 1, x)),
    sy = Math.max(0, Math.min(rows - 1, y - top));
  const x0 = Math.min(tw - 2, Math.floor(sx)),
    y0 = Math.min(rows - 2, Math.floor(sy));
  const tx = sx - x0,
    ty = sy - y0,
    i = (y0 * tw + x0) * 4 + c;
  return (
    (softened[i] * (1 - tx) + softened[i + 4] * tx) * (1 - ty) +
    (softened[i + tw * 4] * (1 - tx) + softened[i + tw * 4 + 4] * tx) * ty
  );
}

const overlay = Buffer.alloc(width * height * 4);
for (let x = 0; x < width; x++) {
  const u = x / (width - 1);
  const leftX = u < 0.5 ? 470 * u * 2 : 470 * Math.pow((1 - u) * 2, 1.12);
  const rightX = 1124 - (width - 1 - x) / 4.5;
  const rightBlend = smooth(0.905, 0.965, u);
  for (let y = 760; y < height; y++) {
    const drift = smooth(0.5, 0.78, u) * (7 * Math.sin(u * 29) + 4 * Math.sin(u * 47));
    const sy = 480 + (y - 850) / 2.05 + drift;
    const aLeft = sample(leftX, sy, 3) * (1 - rightBlend);
    const aRight = sample(rightX, sy, 3) * rightBlend;
    const upperFade = smooth(760, 870, y);
    let alpha = (aLeft + aRight) * upperFade;
    const fade = smooth(1175, 1200, y);
    const i = (y * width + x) * 4;
    const white = [246, 247, 251];
    for (let c = 0; c < 3; c++) {
      const cloud = (sample(leftX, sy, c) * aLeft + sample(rightX, sy, c) * aRight) * upperFade;
      overlay[i + c] = Math.round(
        alpha ? (cloud * (1 - fade) + white[c] * fade) / (alpha * (1 - fade) + fade) : white[c]
      );
    }
    alpha = alpha * (1 - fade) + fade;
    overlay[i + 3] = Math.round(255 * clamp(alpha));
  }
}
await sharp(`${dir}/hero-background-planets-2560x1200.png`)
  .composite([{ input: overlay, raw: { width, height, channels: 4 } }])
  .png()
  .toFile(`${dir}/hero-background-airy-clouds-2560x1200.png`);
