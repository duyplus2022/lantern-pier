#!/usr/bin/env node
/**
 * build_portals.mjs — export ONE Lantern Pier codebase to 3 targets, no fork ([L1210-121300]).
 *
 *   node tools/build_portals.mjs            -> dist/web, dist/itch, dist/crazygames (+ .zip for itch/crazygames)
 *
 * Each target gets byte-identical src/, data/, assets/, styles.css. The ONLY per-target
 * difference is a 1-line portal-config.js (window.__LP_PORTAL__ = '<id>') injected before
 * the main module, plus CNAME kept for web only. Presets live in src/platform/PortalConfig.js.
 * Node 24 stdlib only; zip is written with a tiny STORE/DEFLATE writer (zlib) — no deps.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const RUNTIME = ['index.html', 'styles.css', 'manifest.webmanifest', 'sw.js', 'data', 'src', 'assets'];
const TARGETS = [
  { id: 'web', keepCname: true, zip: false },
  { id: 'itch', keepCname: false, zip: true },
  { id: 'crazygames', keepCname: false, zip: true },
];

function copyRecursive(src, dst) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const name of fs.readdirSync(src).sort()) copyRecursive(path.join(src, name), path.join(dst, name));
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

function listFiles(dir, base = dir) {
  const out = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) out.push(...listFiles(p, base));
    else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function writeZip(srcDir, outZip) {
  const files = listFiles(srcDir);
  const locals = [];
  const centrals = [];
  let offset = 0;
  const DOS_TIME = 0; // fixed timestamp -> deterministic zips
  const DOS_DATE = (2026 - 1980) << 9 | 12 << 5 | 10;
  for (const rel of files) {
    const data = fs.readFileSync(path.join(srcDir, rel));
    const comp = zlib.deflateRawSync(data, { level: 9 });
    const name = Buffer.from(rel, 'utf8');
    const crc = crc32(data);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8);
    lh.writeUInt16LE(DOS_TIME, 10); lh.writeUInt16LE(DOS_DATE, 12); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
    locals.push(lh, name, comp);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(8, 10);
    ch.writeUInt16LE(DOS_TIME, 12); ch.writeUInt16LE(DOS_DATE, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20);
    ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(offset, 42);
    centrals.push(ch, name);
    offset += lh.length + name.length + comp.length;
  }
  const cdSize = centrals.reduce((a, b) => a + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cdSize, 12); end.writeUInt32LE(offset, 16);
  fs.writeFileSync(outZip, Buffer.concat([...locals, ...centrals, end]));
  return files.length;
}

const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
const report = { builtAt: new Date().toISOString(), targets: [] };

for (const t of TARGETS) {
  const out = path.join(DIST, t.id);
  for (const item of RUNTIME) copyRecursive(path.join(ROOT, item), path.join(out, item));
  if (t.keepCname && fs.existsSync(path.join(ROOT, 'CNAME'))) fs.copyFileSync(path.join(ROOT, 'CNAME'), path.join(out, 'CNAME'));
  fs.writeFileSync(path.join(out, 'portal-config.js'), `window.__LP_PORTAL__ = '${t.id}';\n`, 'utf8');
  const idx = path.join(out, 'index.html');
  const html = fs.readFileSync(idx, 'utf8');
  const marker = '<script type="module" src="./src/main.js"></script>';
  if (!html.includes(marker)) throw new Error('index.html main module marker not found');
  fs.writeFileSync(idx, html.replace(marker, `<script src="./portal-config.js"></script>\n  ${marker}`), 'utf8');

  const entry = { id: t.id, dir: path.relative(ROOT, out).split(path.sep).join('/'), files: listFiles(out).length };
  if (t.zip) {
    const zipPath = path.join(DIST, `lantern-pier-${t.id}.zip`);
    entry.zipEntries = writeZip(out, zipPath);
    entry.zip = path.basename(zipPath);
    entry.zipBytes = fs.statSync(zipPath).size;
    entry.zipSha256 = sha(zipPath);
  }
  report.targets.push(entry);
}

// Prove "no fork": every shared runtime file must be byte-identical across all 3 targets
const shared = listFiles(path.join(DIST, 'web')).filter((f) => f !== 'index.html' && f !== 'portal-config.js' && f !== 'CNAME');
let mismatches = 0;
for (const f of shared) {
  const h = sha(path.join(DIST, 'web', f));
  for (const t of ['itch', 'crazygames']) if (sha(path.join(DIST, t, f)) !== h) mismatches += 1;
}
report.sharedFiles = shared.length;
report.sharedMismatches = mismatches;
fs.writeFileSync(path.join(DIST, 'BUILD_REPORT.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (mismatches) process.exit(1);
