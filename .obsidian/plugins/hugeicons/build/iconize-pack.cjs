#!/usr/bin/env node
// Builds an Iconize icon pack (.obsidian/icons/hugeicons.zip) from the free Hugeicons set.
// Iconize shows it as "hugeicons" with prefix "Hu" (e.g. HuSearch01).
//
// Usage: node iconize-pack.cjs <path/to/hugeicons/package>

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const hugeDir = process.argv[2];
if (!hugeDir) {
  console.error('usage: node iconize-pack.cjs <hugeicons package dir>');
  process.exit(1);
}
const esm = path.join(hugeDir, 'dist', 'esm');
const out = path.resolve(__dirname, '..', '..', '..', 'icons', 'hugeicons.zip');

const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const entries = [];
let count = 0;
for (const file of fs.readdirSync(esm)) {
  if (!/^[A-Z0-9][A-Za-z0-9]*Icon\.js$/.test(file)) continue;
  const src = fs.readFileSync(path.join(esm, file), 'utf8');
  const start = src.indexOf('[');
  const end = src.lastIndexOf('];');
  if (start < 0 || end < 0) continue;
  const nodes = Function('return ' + src.slice(start, end + 1))();
  const body = nodes
    .map(([tag, attrs]) => {
      const a = Object.entries(attrs)
        .filter(([k]) => k !== 'key')
        .map(([k, v]) => `${kebab(k)}="${esc(v)}"`)
        .join(' ');
      return `<${tag} ${a}/>`;
    })
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">${body}</svg>`;
  entries.push([file.replace(/Icon\.js$/, '.svg'), Buffer.from(svg)]);
  count++;
}

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, zip(entries));
console.log(`${count} icons -> ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} KiB)`);

// Minimal zip writer (deflate, files at the archive root).
function zip(files) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const [name, data] of files) {
    const nameBuf = Buffer.from(name);
    const deflated = zlib.deflateRawSync(data);
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(deflated.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    parts.push(local, nameBuf, deflated);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE(20, 4);
    dir.writeUInt16LE(20, 6);
    dir.writeUInt16LE(8, 10);
    dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(deflated.length, 20);
    dir.writeUInt32LE(data.length, 24);
    dir.writeUInt16LE(nameBuf.length, 28);
    dir.writeUInt32LE(offset, 42);
    central.push(dir, nameBuf);
    offset += local.length + nameBuf.length + deflated.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, centralBuf, end]);
}
