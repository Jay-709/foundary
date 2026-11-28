import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, '.out');
const standaloneDir = path.join(root, '.next', 'standalone');
const staticSrc = path.join(root, '.next', 'static');
const staticDst = path.join(outDir, '.next', 'static');
const publicSrc = path.join(root, 'public');
const publicDst = path.join(outDir, 'public');

if (!fs.existsSync(standaloneDir)) {
  console.error('Standalone output not found at .next/standalone');
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.cpSync(standaloneDir, outDir, { recursive: true });

if (fs.existsSync(staticSrc)) {
  fs.mkdirSync(path.dirname(staticDst), { recursive: true });
  fs.cpSync(staticSrc, staticDst, { recursive: true });
}
if (fs.existsSync(publicSrc)) {
  fs.cpSync(publicSrc, publicDst, { recursive: true });
}

console.log('Packaged standalone Foundary server into .out/');
