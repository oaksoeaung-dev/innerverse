#!/usr/bin/env node
// Regenerates ../main.js: maps every icon Obsidian ships (Lucide + its own built-ins)
// to a Hugeicons free icon.
//
// Usage (use the bundle Obsidian actually runs: the newest obsidian-*.asar in the app's
// data folder, e.g. %APPDATA%\obsidian, not the older one in the install folder):
//   npx @electron/asar extract-file "%APPDATA%/obsidian/obsidian-<version>.asar" app.js
//   npm pack @hugeicons/core-free-icons && tar xzf hugeicons-core-free-icons-*.tgz
//   node build.cjs <path/to/app.js> <path/to/hugeicons/package>

const fs = require('fs');
const path = require('path');

const [appJsPath, hugeDir] = process.argv.slice(2);
if (!appJsPath || !hugeDir) {
  console.error('usage: node build.cjs <app.js> <hugeicons package dir>');
  process.exit(1);
}

const app = fs.readFileSync(appJsPath, 'utf8');
const esm = path.join(hugeDir, 'dist', 'esm');

// --- Obsidian icon tables -------------------------------------------------
// Minified names change between releases, so the Lucide table is found by its first key
// and read by matching braces (its strings hold only path data, never braces or quotes).
const lucideMatch = /[A-Za-z_$][\w$]*=\{"a-arrow-down":\[/.exec(app);
if (!lucideMatch) throw new Error('Lucide table not found; app.js layout changed');
const lucideStart = app.indexOf('{', lucideMatch.index);
let depth = 0;
let lucideEnd = lucideStart;
for (let inStr = false; lucideEnd < app.length; lucideEnd++) {
  const c = app[lucideEnd];
  if (c === '"' && app[lucideEnd - 1] !== '\\') inStr = !inStr;
  if (inStr) continue;
  if (c === '{') depth++;
  else if (c === '}' && --depth === 0) break;
}
const lucide = Function('return ' + app.slice(lucideStart, lucideEnd + 1))();

// --- Hugeicons aliases (Lucide-style names -> icon file) --------------------
const index = fs.readFileSync(path.join(esm, 'index.js'), 'utf8');
const alias = {};
for (const m of index.matchAll(/export \{([^}]*)\} from '\.\/([A-Za-z0-9]+)\.js'/g)) {
  for (const part of m[1].split(',')) {
    const name = part.trim().split(' as ')[1];
    if (name) alias[name] = m[2];
  }
}
const pascal = (s) => s.split('-').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const look = (n) => alias[pascal(n)] || alias[pascal(n) + 'Icon'] || null;

// Hand-picked mappings, applied on top of the automatic ones.
const LUCIDE_OVERRIDES = {
  'chevrons-down-up': 'UnfoldLessIcon', // collapse all
  'chevrons-up-down': 'UnfoldMoreIcon', // expand all, dropdown chevrons
  'pencil': 'PencilEdit01Icon', // Hugeicons' Pencil is an upright tip; this one is diagonal
  'edit-3': 'Edit02Icon',
  'pen-line': 'Edit02Icon',
  'align-center-horizontal': 'AlignHorizontalCenterIcon',
  'align-center-vertical': 'AlignVerticalCenterIcon',
  'arrow-right-left': 'ArrowDataTransferHorizontalIcon',
  'link-2off': 'LinkOffIcon',
  'list-check': 'ListChecksIcon',
  'move-3d': 'MoveThreeDIcon',
  'navigation-2off': 'Navigation2OffIcon',
  'scan-qr-code': 'QrCodeIcon',
};
// Obsidian's own (non-Lucide) icons, keyed by icon id.
const BUILTIN = {
  'right-triangle': 'ArrowDown01Icon',
  'left-arrow': 'ArrowLeft01Icon',
  'right-arrow': 'ArrowRight01Icon',
  'sidebar-left': 'SidebarLeftIcon',
  'sidebar-right': 'SidebarRightIcon',
  'sidebar-toggle-button-icon': 'SidebarLeftIcon',
  'help': 'HelpCircleIcon',
  'question-mark-glyph': 'HelpCircleIcon',
  'broken-link': 'Unlink01Icon',
  'link': 'Link01Icon',
  'link-glyph': 'Link01Icon',
  'check-small': 'CheckmarkCircle01Icon',
  'dice': 'DiceIcon',
  'dice-glyph': 'DiceIcon',
  'paused': 'PauseCircleIcon',
  'heading-glyph': 'HeadingIcon',
  'keyboard-toggle': 'KeyboardIcon',
  'discord': 'DiscordIcon',
};

// Group identical Lucide entries so renamed/legacy names share a match.
const groups = {};
for (const k in lucide) (groups[JSON.stringify(lucide[k])] ||= []).push(k);

const map = {}; // svg class -> hugeicons file
const missing = [];
for (const k in lucide) {
  let f = groups[JSON.stringify(lucide[k])].map((o) => LUCIDE_OVERRIDES[o]).find(Boolean) || look(k);
  if (!f) for (const o of groups[JSON.stringify(lucide[k])]) if ((f = LUCIDE_OVERRIDES[o] || look(o))) break;
  if (!f) {
    const c = [];
    const a = k.match(/^(.*)-(circle|square)(-.*)?$/);
    if (a) c.push(`${a[2]}-${a[1]}${a[3] || ''}`);
    const b = k.match(/^(circle|square)-(.*)$/);
    if (b) c.push(`${b[2]}-${b[1]}`);
    if (/-\d$/.test(k)) c.push(k.replace(/-\d$/, ''));
    for (const x of c) if ((f = look(x))) break;
  }
  if (f) map['lucide-' + k] = f;
  else missing.push(k);
}
for (const [id, f] of Object.entries(BUILTIN)) map[id] = f;

// --- Convert icon data to inner SVG markup ---------------------------------
// Root <svg> already has stroke=currentColor, round caps/joins, and Obsidian
// sets stroke-width from --icon-stroke, so those attributes are dropped.
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const DROP = { key: 1, stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: '1.5' };
function toMarkup(file) {
  const src = fs.readFileSync(path.join(esm, file + '.js'), 'utf8');
  const body = src.slice(src.indexOf('['), src.lastIndexOf('];') + 1);
  const nodes = Function('return ' + body)();
  return nodes
    .map(([tag, attrs]) => {
      const a = Object.entries(attrs)
        .filter(([k, v]) => !(DROP[k] === 1 || DROP[k] === String(v)))
        .map(([k, v]) => `${kebab(k)}="${esc(v)}"`)
        .join(' ');
      return `<${tag} ${a}/>`;
    })
    .join('');
}

const files = [...new Set(Object.values(map))].sort();
const fileIdx = Object.fromEntries(files.map((f, i) => [f, i]));
const icons = files.map(toMarkup);
const compactMap = Object.fromEntries(Object.entries(map).map(([k, f]) => [k, fileIdx[f]]));

const runtime = fs.readFileSync(path.join(__dirname, 'runtime.js'), 'utf8');
const out =
  `/* Generated by build/build.cjs — do not edit. Icons: Hugeicons free (MIT), see LICENSE-hugeicons.md */\n` +
  `const ICONS=${JSON.stringify(icons)};\n` +
  `const MAP=${JSON.stringify(compactMap)};\n` +
  runtime;
fs.writeFileSync(path.join(__dirname, '..', 'main.js'), out);
fs.copyFileSync(path.join(hugeDir, 'LICENSE.md'), path.join(__dirname, '..', 'LICENSE-hugeicons.md'));

console.log(`lucide: ${Object.keys(lucide).length}, mapped: ${Object.keys(lucide).length - missing.length}, unmapped: ${missing.length}`);
console.log(`builtin mapped: ${Object.keys(BUILTIN).length}, distinct hugeicons: ${files.length}`);
console.log(`main.js: ${(out.length / 1024).toFixed(0)} KiB`);
if (missing.length) console.log('unmapped (kept as Lucide):', missing.join(' '));
