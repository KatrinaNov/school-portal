import { Buffer } from "node:buffer";
import sharp from "sharp";

const directory = "design/hero-assets";
const clamp = (x) => Math.max(0, Math.min(1, x));
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  fz = fz * fz * (3 - 2 * fz);
  const layer = (k) => {
    const a = hash(ix, iy, k) * (1 - fx) + hash(ix + 1, iy, k) * fx;
    const b = hash(ix, iy + 1, k) * (1 - fx) + hash(ix + 1, iy + 1, k) * fx;
    return a * (1 - fy) + b * fy;
  };
  return layer(iz) * (1 - fz) + layer(iz + 1) * fz;
}
function fractal(x, y, z) {
  let sum = 0, amplitude = 0.53;
  for (let i = 0; i < 5; i++) {
    sum += noise(x, y, z) * amplitude;
    x = x * 2.07 + 13.2; y = y * 2.07 + 4.8; z = z * 2.07 + 9.1;
    amplitude *= 0.49;
  }
  return sum;
}

async function planet(radius, colors, seed, gas = false) {
  const scale = 2, r = radius * scale, pad = Math.ceil(r * 0.13) + 4;
  const size = 2 * (r + pad), center = r + pad;
  const pixels = Buffer.alloc(size * size * 4);
  const relief = new Float32Array(size * size);
  const surface = new Float32Array(size * size);
  let state = seed;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const craters = [];
  if (!gas) {
    for (let i = 0; i < 105; i++) {
      const z = random() * 1.15 - 0.15, angle = random() * Math.PI * 2;
      const xy = Math.sqrt(Math.max(0, 1 - z * z));
      craters.push({
        x: xy * Math.cos(angle), y: xy * Math.sin(angle), z,
        radius: 0.018 + Math.pow(random(), 3) * 0.16,
      });
    }
  }
  for (let y = pad; y < size - pad; y++) {
    for (let x = pad; x < size - pad; x++) {
      const nx = (x + 0.5 - center) / r, ny = (y + 0.5 - center) / r;
      const d2 = nx * nx + ny * ny;
      if (d2 >= 1) continue;
      const nz = Math.sqrt(1 - d2);
      const n = fractal(nx * 4 + seed * 0.01, ny * 4, nz * 4);
      const fine = fractal(nx * 23, ny * 23 + seed * 0.01, nz * 23);
      let h = (n - 0.5) * 0.009 + (fine - 0.5) * 0.003;
      let tint = (n - 0.5) * 0.8 + (fine - 0.5) * 0.3;
      if (gas) {
        const bands = Math.sin((ny + (n - 0.5) * 0.35 + nz * 0.09) * 29);
        tint += bands * 0.11;
        h *= 0.25;
      }
      for (const c of craters) {
        const dot = nx * c.x + ny * c.y + nz * c.z;
        if (dot < 1 - c.radius * c.radius * 1.15) continue;
        const d = Math.sqrt(Math.max(0, 2 - 2 * dot)) / c.radius;
        if (d > 1.5) continue;
        const rim = Math.exp(-Math.pow((d - 0.97) / 0.16, 2));
        const bowl = 1 - smooth(0.15, 0.90, d);
        h += c.radius * (rim * 0.10 - bowl * 0.17);
        tint += rim * 0.13 - bowl * 0.13;
      }
      const i = y * size + x;
      relief[i] = h * r;
      surface[i] = tint;
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x + 0.5 - center) / r, ny = (y + 0.5 - center) / r;
      const distance = Math.sqrt(nx * nx + ny * ny);
      const i = y * size + x, p = i * 4;
      if (distance > 1) {
        const halo = Math.exp(-(distance - 1) * r / (r * 0.018 + 1)) * 0.32;
        const lit = clamp(0.48 - nx * 0.35 - ny * 0.40);
        pixels[p] = colors[2][0]; pixels[p + 1] = colors[2][1]; pixels[p + 2] = colors[2][2];
        pixels[p + 3] = Math.round(255 * halo * lit * (1 - smooth(1.05, 1.12, distance)));
        continue;
      }
      const nz = Math.sqrt(Math.max(0, 1 - distance * distance));
      const dx = x > 0 && x < size - 1 ? (relief[i + 1] - relief[i - 1]) * 0.5 : 0;
      const dy = y > 0 && y < size - 1 ? (relief[i + size] - relief[i - size]) * 0.5 : 0;
      const ax = nx - dx * 1.5, ay = ny - dy * 1.5;
      const length = Math.sqrt(ax * ax + ay * ay + nz * nz) || 1;
      const light = clamp((-0.57 * ax - 0.60 * ay + 0.57 * nz) / length);
      const illumination = clamp(0.055 + Math.pow(light, 0.83) * 0.945);
      const tint = Math.max(-0.4, Math.min(0.4, surface[i]));
      const limb = Math.pow(1 - nz, 3) * clamp(0.36 - nx * 0.23 - ny * 0.29);
      for (let c = 0; c < 3; c++) {
        const dark = colors[0][c], bright = colors[1][c], atmosphere = colors[2][c];
        const value = (dark + (bright - dark) * illumination) * (1 + tint);
        pixels[p + c] = Math.round(Math.min(255, value * (1 - limb) + atmosphere * limb));
      }
      pixels[p + 3] = Math.round(255 * clamp((1 - distance) * r + 0.5));
    }
  }
  return sharp(pixels, { raw: { width: size, height: size, channels: 4 } })
    .resize(Math.round(size / scale), Math.round(size / scale), { kernel: "lanczos3" })
    .png().toBuffer();
}

const base = `${directory}/hero-background-2560x1200.png`;
const width = 2560, height = 1200;
const placements = [
  { x: 2150, y: 205, r: 53, seed: 17, gas: true, colors: [[19, 16, 49], [164, 121, 218], [134, 116, 229]] },
  { x: 2590, y: 670, r: 185, seed: 43, gas: false, colors: [[6, 14, 33], [77, 106, 157], [81, 130, 206]] },
  { x: 1280, y: 850, r: 27, seed: 81, gas: false, colors: [[24, 15, 47], [170, 106, 196], [137, 103, 207]] },
];
const layers = [];
for (const p of placements) {
  const buffer = await planet(p.r, p.colors, p.seed, p.gas);
  const meta = await sharp(buffer).metadata();
  const left = Math.round(p.x - meta.width / 2), top = Math.round(p.y - meta.height / 2);
  const clipWidth = Math.min(meta.width, width - left);
  const clipHeight = Math.min(meta.height, height - top);
  const input = clipWidth === meta.width && clipHeight === meta.height ? buffer :
    await sharp(buffer).extract({ left: 0, top: 0, width: clipWidth, height: clipHeight }).png().toBuffer();
  layers.push({ input, left, top });
}
await sharp(base).composite(layers).png().toFile(`${directory}/hero-background-planets-2560x1200.png`);
