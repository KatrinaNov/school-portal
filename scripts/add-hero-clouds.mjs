import { Buffer } from "node:buffer";
import sharp from "sharp";

const directory = "design/hero-assets";
const width = 2560, height = 1200;
const bank = await sharp(`${directory}/cloud-bank.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const overlay = Buffer.alloc(width * height * 4);
const clamp = (x) => Math.max(0, Math.min(1, x));
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function sample(x, y, channel) {
  const w = bank.info.width, h = bank.info.height;
  const sx = clamp(x) * (w - 1), sy = clamp(y) * (h - 1);
  const x0 = Math.min(w - 2, Math.floor(sx)), y0 = Math.min(h - 2, Math.floor(sy));
  const tx = sx - x0, ty = sy - y0, i = (y0 * w + x0) * 4 + channel;
  return (bank.data[i] * (1 - tx) + bank.data[i + 4] * tx) * (1 - ty) +
    (bank.data[i + w * 4] * (1 - tx) + bank.data[i + w * 4 + 4] * tx) * ty;
}
let texturePosition = 170;
for (let x = 0; x < width; x++) {
  const u = x / (width - 1);
  const edge = Math.pow(Math.abs(2 * u - 1), 1.85);
  const lobe = 38 * Math.exp(-Math.pow((u - 0.13) / 0.15, 2)) +
    28 * Math.exp(-Math.pow((u - 0.88) / 0.13, 2));
  const depth = 117 + 260 * edge + lobe + 10 * Math.sin(u * 17 + 0.7);
  // Keep large billows visible even where the bank narrows in the center.
  const cloudScale = Math.max(0.78, depth / 400);
  texturePosition += 1 / cloudScale;
  const margin = 32;
  const span = bank.info.width - 1 - margin * 2;
  const period = 2 * span;
  const wrapped = texturePosition % period;
  const textureX = (margin + (wrapped <= span ? wrapped : period - wrapped)) /
    (bank.info.width - 1);
  const top = height - depth;
  for (let y = Math.max(0, Math.floor(top)); y < height; y++) {
    const t = clamp((y - top) / depth);
    const cloudY = clamp((y - top) / (400 * cloudScale));
    const i = (y * width + x) * 4;
    const bankAlpha = sample(textureX, cloudY, 3) / 255;
    const mist = smooth(0.64, 0.98, t);
    const alpha = bankAlpha + mist * (1 - bankAlpha);
    const white = [246, 247, 251];
    if (alpha > 0) {
      for (let c = 0; c < 3; c++) {
        const cloud = sample(textureX, cloudY, c);
        overlay[i + c] = Math.round((cloud * bankAlpha + white[c] * mist * (1 - bankAlpha)) / alpha);
      }
      overlay[i + 3] = Math.round(alpha * 255);
    }
  }
}
await sharp(`${directory}/hero-background-planets-2560x1200.png`)
  .composite([{ input: overlay, raw: { width, height, channels: 4 } }])
  .png().toFile(`${directory}/hero-background-planets-clouds-2560x1200.png`);
