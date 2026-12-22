import { mkdir } from "node:fs/promises";
import { Buffer } from "node:buffer";
import sharp from "sharp";

const source = "design/combined-mockup.png";
const output = "design/hero-assets";
await mkdir(output, { recursive: true });

const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (x, y) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y) {
  const ix = Math.floor(x),
    iy = Math.floor(y);
  let fx = x - ix,
    fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy),
    b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1),
    d = hash(ix + 1, iy + 1);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}
function fbm(x, y) {
  let value = 0,
    amplitude = 0.53;
  for (let i = 0; i < 5; i++) {
    value += amplitude * noise(x, y);
    x = x * 2.03 + 11.7;
    y = y * 2.03 + 7.3;
    amplitude *= 0.49;
  }
  return value;
}
let seed = 924713;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

async function spaceBackground(file, width, height, phase) {
  const pixels = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const warp = fbm(u * 5 + phase, v * 5 + 2);
      const detail = fbm(u * 19 + warp * 3, v * 14 + warp * 2 + phase);
      const fine = noise(u * 155 + 3, v * 115 + phase);
      const center = 0.77 - 0.4 * v + 0.035 * Math.sin(v * 8 + phase);
      const distance = (u - center) / (0.13 + warp * 0.12);
      const band = Math.exp(-distance * distance);
      const haze = band * (0.2 + 1.8 * Math.pow(detail, 2.4));
      const knots = band * smooth(0.52, 0.82, detail) * (0.35 + fine * 0.65);
      const pink = smooth(0.37, 0.7, warp);
      const blue = Math.exp(-Math.pow((u - 0.24) / 0.38, 2) - Math.pow((v - 0.66) / 0.52, 2));
      const mist =
        phase === 0
          ? Math.exp(-Math.pow((u - 0.2) / 0.31, 2) - Math.pow((v - 0.42) / 0.49, 2)) *
            (0.74 + warp * 0.26)
          : 0;
      const grain = (hash(x + 1903, y + 811) - 0.5) * 5;
      const p = (y * width + x) * 3;
      pixels[p] = Math.max(
        0,
        Math.min(255, 7 + blue * 10 + mist * 145 + haze * (60 + 57 * pink) + knots * 112 + grain)
      );
      pixels[p + 1] = Math.max(
        0,
        Math.min(
          255,
          12 + blue * 18 + mist * 151 + haze * (62 + 20 * (1 - pink)) + knots * 102 + grain
        )
      );
      pixels[p + 2] = Math.max(
        0,
        Math.min(255, 29 + blue * 31 + mist * 163 + haze * 123 + knots * 105 + grain)
      );
    }
  }
  const add = (x, y, r, g, b, amount) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = (y * width + x) * 3;
    pixels[p] = Math.min(255, pixels[p] + r * amount);
    pixels[p + 1] = Math.min(255, pixels[p + 1] + g * amount);
    pixels[p + 2] = Math.min(255, pixels[p + 2] + b * amount);
  };
  const count = Math.round((width * height) / 210);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * width),
      y = Math.floor(random() * height);
    const t = random(),
      warm = random() < 0.15;
    const color = warm ? [255, 194, 139] : [177, 205, 255];
    if (t < 0.985) {
      add(x, y, ...color, 0.18 + random() * 0.76);
    } else {
      const radius = 3 + random() * 6;
      for (let dy = -Math.ceil(radius); dy <= radius; dy++) {
        for (let dx = -Math.ceil(radius); dx <= radius; dx++) {
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d <= radius)
            add(x + dx, y + dy, ...color, 0.32 * Math.exp((-d * d) / (radius * radius * 0.2)));
        }
      }
      add(x, y, 255, 255, 255, 1);
      for (let k = 1; k < radius * 0.8; k++) {
        const a = 0.65 * (1 - k / (radius * 0.8));
        add(x + k, y, ...color, a);
        add(x - k, y, ...color, a);
        add(x, y + k, ...color, a);
        add(x, y - k, ...color, a);
      }
    }
  }
  await sharp(pixels, { raw: { width, height, channels: 3 } })
    .png()
    .toFile(file);
}

const crop = { left: 490, top: 120, width: 590, height: 550 };
const detail = await sharp(source).extract(crop).removeAlpha().raw().toBuffer();
const maskSvg = (content) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="590" height="550" viewBox="0 0 885 825">${content}</svg>`
  );
const makeMask = async (svg, blur = 0.5) =>
  sharp(maskSvg(svg)).blur(blur).ensureAlpha().raw().toBuffer();
async function cutout(mask, file, cleanCharacter = false) {
  const rgba = Buffer.alloc(590 * 550 * 4);
  for (let i = 0; i < 590 * 550; i++) {
    const x = i % 590,
      y = Math.floor(i / 590);
    let alpha = mask[i * 4 + 3];
    if (cleanCharacter && x > 0 && x < 589 && y > 0 && y < 549) {
      let minimum = alpha;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          minimum = Math.min(minimum, mask[((y + dy) * 590 + x + dx) * 4 + 3]);
        }
      }
      alpha = 0.25 * alpha + 0.75 * minimum;
      const r = detail[i * 3],
        b = detail[i * 3 + 2];
      if (y * 1.5 < 150 || (x * 1.5 > 515 && y * 1.5 < 280)) {
        alpha *= smooth(-18, 24, r - b * 0.85);
      }
    }
    rgba[i * 4] = detail[i * 3];
    rgba[i * 4 + 1] = detail[i * 3 + 1];
    rgba[i * 4 + 2] = detail[i * 3 + 2];
    rgba[i * 4 + 3] = Math.round(alpha);
  }
  await sharp(rgba, { raw: { width: 590, height: 550, channels: 4 } })
    .trim({ background: "#00000000", threshold: 3 })
    .png()
    .toFile(file);
}

const character = await makeMask(
  `<defs>
  <linearGradient id="fade" x1="0" x2="0" y1="0" y2="1">
    <stop stop-color="white"/><stop offset=".70" stop-color="white"/>
    <stop offset=".98" stop-color="white" stop-opacity="0"/>
  </linearGradient>
</defs>
<path fill="url(#fade)" d="M350 220
 Q338 188 351 156 Q360 132 384 111 Q390 95 398 80
 Q395 105 424 103 Q476 93 518 54 Q516 79 503 91
 Q539 86 570 71 Q612 49 652 77 Q621 68 597 85
 Q573 102 548 122 Q587 116 619 99 Q604 124 583 140
 Q621 141 645 130 Q656 129 661 139 Q642 138 628 150
 Q607 174 581 190 Q605 190 621 180 Q605 204 575 222
 Q596 222 609 214 Q588 244 560 261 Q539 280 516 285
 Q533 290 540 306 Q547 320 545 351
 Q552 383 565 418 Q577 449 594 467 Q608 477 610 488
 Q604 493 596 489 Q592 493 584 488
 Q615 461 646 456 Q661 451 675 459 Q694 448 709 460
 Q730 472 749 504 Q766 525 782 546 Q806 561 824 587
 Q836 602 835 619 Q820 638 797 655 Q771 682 746 710
 Q703 743 647 775 Q511 811 359 818 Q172 822 26 794
 Q36 761 61 736 Q82 716 99 681 Q112 640 145 609
 Q166 583 184 575 Q199 541 221 526 Q239 516 258 516
 Q286 500 309 475 Q313 446 335 434 Q363 421 391 418
 L399 370 Q376 379 354 377 Q333 372 315 350
 Q298 339 285 323 Q272 314 266 303 Q261 293 267 289
 Q273 286 279 294 Q269 276 276 272 Q282 269 291 285
 Q284 266 291 263 Q298 260 305 282
 Q302 262 309 263 Q315 262 322 288
 Q329 273 335 277 Q340 281 333 304
 Q334 322 350 332 Q370 345 394 322
 L397 302 Q371 290 359 266 Q350 248 350 220Z"/>`,
  0.7
);
await cutout(character, `${output}/kometka-asteroid.png`, true);

const rocketBody = await makeMask(
  `<path fill="white" d="M823 68
 C835 67 833 84 829 105 Q820 150 791 192
 Q791 220 786 242 Q774 263 755 276
 L750 241 L741 228 L720 235 L699 221 L679 220 L658 220
 Q663 200 680 183 Q694 168 713 164
 Q739 115 776 91 Q805 72 823 68Z"/>`,
  0.6
);
const flameMask = await makeMask(
  `<path fill="white" d="M700 211
 Q677 246 660 281 Q638 335 561 420
 Q626 389 675 329 Q711 282 741 227Z"/>`,
  5
);
for (let i = 0; i < 590 * 550; i++) {
  const r = detail[i * 3],
    g = detail[i * 3 + 1],
    b = detail[i * 3 + 2];
  const warmth = smooth(5, 85, r - b * 0.83) * smooth(70, 180, Math.max(r, g));
  rocketBody[i * 4 + 3] = Math.max(
    rocketBody[i * 4 + 3],
    Math.round(flameMask[i * 4 + 3] * warmth)
  );
}
await cutout(rocketBody, `${output}/rocket.png`);

// A continuous cloud bank with a transparent sky and a soft lower edge.
const cw = 1920,
  ch = 400;
const puffs = [];
for (let x = -120; x < cw + 200; x += 125 + random() * 85) {
  const p = { x, y: 215 + random() * 40, rx: 145 + random() * 95, ry: 75 + random() * 100 };
  puffs.push(p);
  for (let j = 0; j < 5; j++) {
    puffs.push({
      x: x + (random() - 0.5) * p.rx * 1.65,
      y: p.y - p.ry * (0.45 + random() * 0.4),
      rx: 32 + random() * 58,
      ry: 27 + random() * 53,
    });
  }
}
for (let i = 0; i < 45; i++) {
  const x = random() * (cw + 160) - 80;
  const y = 145 + random() * 115;
  const r = 28 + random() * 60;
  puffs.push({ x, y, rx: r * (1.05 + random() * 0.5), ry: r });
}
function noise3(x, y, z) {
  const iz = Math.floor(z),
    f = z - iz;
  const t = f * f * (3 - 2 * f);
  return (
    noise(x + iz * 37.1, y + iz * 19.7) * (1 - t) +
    noise(x + (iz + 1) * 37.1, y + (iz + 1) * 19.7) * t
  );
}
function cloudNoise(x, y, z) {
  return (
    noise3(x, y, z) * 0.53 +
    noise3(x * 2.03 + 5, y * 2.03, z * 2.03) * 0.27 +
    noise3(x * 4.11, y * 4.11 + 8, z * 4.11) * 0.14 +
    noise3(x * 8.19, y * 8.19, z * 8.19 + 4) * 0.06
  );
}
const gx = 640,
  gy = 134,
  gz = 56,
  plane = gx * gy;
const density = new Float32Array(plane * gz);
const illumination = new Float32Array(plane * gz);
for (const p of puffs) {
  p.z = (random() - 0.5) * 0.5;
  p.rz = 0.55 + random() * 0.45;
}
for (let z = 0; z < gz; z++) {
  const zz = ((z / (gz - 1)) * 2 - 1) * 1.3;
  for (let y = 0; y < gy; y++) {
    const yy = (y / (gy - 1)) * ch;
    for (let x = 0; x < gx; x++) {
      const xx = (x / (gx - 1)) * cw;
      let field = Math.min((yy - 245) / 70, 1 - zz * zz);
      for (const p of puffs) {
        if (Math.abs(xx - p.x) > p.rx * 1.15 || Math.abs(yy - p.y) > p.ry * 1.15) continue;
        const dx = (xx - p.x) / p.rx,
          dy = (yy - p.y) / p.ry,
          dz = (zz - p.z) / p.rz;
        field = Math.max(field, 1 - dx * dx - dy * dy - dz * dz);
      }
      if (field < -0.65) continue;
      const n = cloudNoise(xx / 48, yy / 48, zz * 2.8);
      density[z * plane + y * gx + x] = smooth(-0.2, 0.28, field + (n - 0.53) * 1.35);
    }
  }
}
// Light travels down through the volume from the upper left and front.
for (let y = 0; y < gy; y++) {
  for (let z = gz - 1; z >= 0; z--) {
    for (let x = 0; x < gx; x++) {
      const i = z * plane + y * gx + x;
      let incoming = 1;
      if (y > 0 && x > 0 && z < gz - 1) {
        const above = (z + 1) * plane + (y - 1) * gx + x - 1;
        incoming =
          (illumination[above] +
            illumination[above + 1] +
            illumination[above - plane] +
            illumination[above - plane + 1]) /
          4;
      }
      illumination[i] = incoming * Math.exp(-density[i] * 0.12);
    }
  }
}
const rw = 1280,
  rh = 267,
  rgba = Buffer.alloc(rw * rh * 4);
for (let y = 0; y < rh; y++) {
  const fy = (y / (rh - 1)) * (gy - 1),
    y0 = Math.min(gy - 2, Math.floor(fy)),
    ty = fy - y0;
  for (let x = 0; x < rw; x++) {
    const fx = (x / (rw - 1)) * (gx - 1),
      x0 = Math.min(gx - 2, Math.floor(fx)),
      tx = fx - x0;
    const sample = (volume, z) => {
      const i = z * plane + y0 * gx + x0;
      return (
        (volume[i] * (1 - tx) + volume[i + 1] * tx) * (1 - ty) +
        (volume[i + gx] * (1 - tx) + volume[i + gx + 1] * tx) * ty
      );
    };
    let opacity = 0,
      red = 0,
      green = 0,
      blue = 0;
    for (let z = gz - 1; z >= 0 && opacity < 0.995; z--) {
      const d = sample(density, z);
      if (d < 0.005) continue;
      const a = 1 - Math.exp(-d * 0.24);
      const light = clamp(0.28 + 0.72 * sample(illumination, z));
      const weight = (1 - opacity) * a;
      red += weight * (137 + 118 * light);
      green += weight * (158 + 97 * light);
      blue += weight * (200 + 55 * light);
      opacity += weight;
    }
    const i = (y * rw + x) * 4;
    if (opacity > 0) {
      rgba[i] = Math.round(red / opacity);
      rgba[i + 1] = Math.round(green / opacity);
      rgba[i + 2] = Math.round(blue / opacity);
      rgba[i + 3] = Math.round(opacity * (1 - smooth(0.81, 1, y / rh)) * 255);
    }
  }
}
await sharp(rgba, { raw: { width: rw, height: rh, channels: 4 } })
  .resize(cw, ch, { kernel: "lanczos3" })
  .png()
  .toFile(`${output}/cloud-bank.png`);

await spaceBackground(`${output}/space-hero.png`, 1920, 1080, 0);
await spaceBackground(`${output}/space-footer.png`, 1920, 720, 4.7);
await spaceBackground(`${output}/hero-background-2560x1200.png`, 2560, 1200, 0);
