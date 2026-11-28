/**
 * Generates crisp 4x-supersampled transparent RGBA PNG & ICO brand assets
 * matching Pulse's exact concentric double-ring logo geometry in Foundary Red.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const pubDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(pubDir, { recursive: true });

// CRC32 table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function gradientRed(nx, ny) {
  // Diagonal bottom-left (0,1) -> top-right (1,0), exact Pulse gradient angle
  const t = Math.max(0, Math.min(1, (nx + (1 - ny)) * 0.5));
  // 0.0: #FF5A5F (255, 90, 95), 0.45: #EF233C (239, 35, 60), 1.0: #B91C1C (185, 28, 28)
  if (t <= 0.45) {
    const k = t / 0.45;
    return [Math.round(lerp(255, 239, k)), Math.round(lerp(90, 35, k)), Math.round(lerp(95, 60, k))];
  }
  const k = (t - 0.45) / 0.55;
  return [Math.round(lerp(239, 185, k)), Math.round(lerp(35, 28, k)), Math.round(lerp(60, 28, k))];
}

function renderLogo(size, padFrac = 0.08) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const R = size * (0.5 - padFrac);
  // Matches Pulse logo ring ratios: outer [0.76R..1.00R], inner [0.34R..0.58R]
  const outerMin = 0.76 * R;
  const outerMax = 1.00 * R;
  const innerMin = 0.34 * R;
  const innerMax = 0.58 * R;
  const ss = 4; // 4x4 supersampling

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let hits = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const px = x + (sx + 0.5) / ss - cx;
          const py = y + (sy + 0.5) / ss - cy;
          const d = Math.hypot(px, py);
          if ((d >= outerMin && d <= outerMax) || (d >= innerMin && d <= innerMax)) {
            hits++;
          }
        }
      }
      if (hits > 0) {
        const [r, g, b] = gradientRed(x / size, y / size);
        const a = Math.round((hits / (ss * ss)) * 255);
        const idx = (y * size + x) * 4;
        rgba[idx] = r;
        rgba[idx + 1] = g;
        rgba[idx + 2] = b;
        rgba[idx + 3] = a;
      }
    }
  }
  return encodePng(size, size, rgba);
}

// Wrap a 32x32 PNG directly into a valid ICO container (supported by all modern browsers)
function pngToIco(pngBuf, size = 32) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // ICO
  header.writeUInt16LE(1, 4); // 1 image
  const entry = Buffer.alloc(16);
  entry[0] = size === 256 ? 0 : size;
  entry[1] = size === 256 ? 0 : size;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, pngBuf]);
}

fs.writeFileSync(path.join(pubDir, 'logo.png'), renderLogo(512, 0.14));
fs.writeFileSync(path.join(pubDir, 'icon.png'), renderLogo(192, 0.06));
fs.writeFileSync(path.join(pubDir, 'apple-icon.png'), renderLogo(180, 0.08));
const png32 = renderLogo(32, 0.04);
fs.writeFileSync(path.join(pubDir, 'favicon-32x32.png'), png32);
fs.writeFileSync(path.join(pubDir, 'favicon.ico'), pngToIco(png32, 32));
console.log('Generated Foundary red logo assets in public/');
