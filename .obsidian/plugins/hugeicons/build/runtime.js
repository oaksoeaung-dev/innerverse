const { MarkdownView, Plugin } = require('obsidian');

// Obsidian renders every icon by cloning a cached <svg class="svg-icon <id>">.
// Hooking SVGSVGElement#cloneNode lets us rewrite each cached icon once, the
// first time it is used; every later clone is already a Hugeicon.
const DONE = 'hugeicon';

function swap(svg) {
  const cl = svg.classList;
  if (!cl.contains('svg-icon') || cl.contains(DONE)) return;
  for (const c of cl) {
    const i = MAP[c];
    if (i === undefined) continue;
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.innerHTML = ICONS[i];
    cl.add(DONE);
    return;
  }
}

// Iconize draws :HuName: shortcodes in notes only after it has unpacked every icon of
// every pack, which for the 6,100-icon Hugeicons pack takes ~15 s after startup. Until
// then notes show the raw shortcode. In rendered markdown (reading view, embeds,
// callouts) this plugin reads single icons straight out of the same zip and draws them
// at once, in the markup Iconize uses; once Iconize has loaded it draws them first and
// this code finds nothing left to do.
const ICONIZE = 'obsidian-icon-folder';
const PACK = 'hugeicons';
const PREFIX = 'Hu';
const ICON = 'cm-iconize-icon';

// Iconize sizes icons to the surrounding text; 1em does the same without measuring.
function sized(svg) {
  return svg.replace(/<svg\b[^>]*>/, (tag) => {
    tag = tag.replace(/\s(width|height)="[^"]*"/g, '');
    if (!/\sfill="/.test(tag)) tag = tag.replace('<svg', '<svg fill="currentColor"');
    return tag.replace('<svg', '<svg width="1em" height="1em"');
  });
}

function show(span, svg) {
  span.style.display = 'inline-flex';
  span.style.transform = 'translateY(13%)';
  span.innerHTML = svg;
}

module.exports = class HugeiconsPlugin extends Plugin {
  onload() {
    this.pack = this.loadPack().catch((err) => {
      console.error('Hugeicons: could not read the Iconize icon pack', err);
      return null;
    });
    this.patch(window);
    this.registerEvent(this.app.workspace.on('window-open', (_ww, win) => this.patch(win)));
    this.sweep(document);
    this.app.workspace.onLayoutReady(() => {
      this.sweep(document);
      this.refreshEditorsWhenIconizeLoads();
    });
  }

  // Live preview: Iconize only marks shortcodes it can already resolve, and looks again
  // on the next editor update, which without this waits for a click or keystroke.
  refreshEditorsWhenIconizeLoads() {
    const events = this.app.plugins.getPlugin(ICONIZE)?.getEventEmitter?.();
    if (!events) return;
    const refresh = () =>
      this.app.workspace.iterateAllLeaves((leaf) => {
        if (leaf.view instanceof MarkdownView) leaf.view.editor?.cm?.dispatch({});
      });
    events.once('allIconsLoaded', refresh);
    this.register(() => events.off('allIconsLoaded', refresh));
  }

  patch(win) {
    this.watch(win.document);
    const proto = win.SVGSVGElement.prototype;
    if (Object.prototype.hasOwnProperty.call(proto, 'cloneNode')) return;
    const original = win.Node.prototype.cloneNode;
    proto.cloneNode = function (deep) {
      swap(this);
      return original.call(this, deep);
    };
    this.register(() => delete proto.cloneNode);
    this.sweep(win.document);
  }

  // Icons drawn before the plugin loaded.
  sweep(doc) {
    doc.querySelectorAll('svg.svg-icon:not(.' + DONE + ')').forEach(swap);
  }

  // Draws shortcodes in whatever rendered markdown is added to the page.
  watch(doc) {
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          const el = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
          if (el?.nodeType === Node.ELEMENT_NODE) this.drawShortcodes(el);
        }
      }
    });
    observer.observe(doc.body, { childList: true, subtree: true });
    this.register(() => observer.disconnect());
    this.drawShortcodes(doc.body);
  }

  async drawShortcodes(root) {
    const roots = root.closest('.markdown-rendered')
      ? [root]
      : root.querySelectorAll('.markdown-rendered');
    if (roots.length === 0) return;
    const settings = this.app.plugins.getPlugin(ICONIZE)?.getSettings?.();
    if (settings?.iconsInNotesEnabled === false) return;
    const mark = (settings?.iconIdentifier || ':').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const shortcode = new RegExp(`${mark}${PREFIX}(\\w{1,62})${mark}`, 'g');

    const nodes = [];
    for (const el of roots) {
      const walker = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        // search, unlike test, leaves lastIndex at 0 for the matchAll below.
        if (node.nodeValue.search(shortcode) !== -1 &&!node.parentElement?.closest(`code, pre, .${ICON}`)) {
          nodes.push(node);
        }
      }
    }
    for (const node of nodes) {
      const text = node.nodeValue;
      const matches = [...text.matchAll(shortcode)];
      const svgs = await Promise.all(matches.map((m) => this.svgFor(m[1])));
      // Skip nodes taken off screen (their replacement is watched) or that Iconize has
      // drawn while the icons were being read.
      if (!node.isConnected || node.nodeValue !== text || svgs.every((svg) => !svg)) continue;
      const out = document.createDocumentFragment();
      let last = 0;
      matches.forEach((m, i) => {
        if (!svgs[i]) return;
        out.append(text.slice(last, m.index));
        const id = PREFIX + m[1];
        const span = createSpan({
          cls: ICON,
          attr: { 'aria-label': id, 'data-icon': id, 'aria-hidden': 'true' },
        });
        show(span, svgs[i]);
        out.append(span);
        last = m.index + m[0].length;
      });
      out.append(text.slice(last));
      node.replaceWith(out);
    }
  }

  // Indexes the zip's central directory; icons are inflated one at a time when needed.
  async loadPack() {
    const dir = this.app.plugins.getPlugin(ICONIZE)?.getSettings?.().iconPacksPath
      ?? `${this.app.vault.configDir}/icons`;
    const buf = await this.app.vault.adapter.readBinary(`${dir.replace(/^\/+/, '')}/${PACK}.zip`);
    const view = new DataView(buf);
    let end = buf.byteLength - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) throw new Error(`${PACK}.zip is not a zip file`);

    const decoder = new TextDecoder();
    const entries = new Map();
    let p = view.getUint32(end + 16, true);
    for (let i = view.getUint16(end + 10, true); i > 0; i--) {
      if (view.getUint32(p, true) !== 0x02014b50) break;
      const nameLength = view.getUint16(p + 28, true);
      const name = decoder.decode(new Uint8Array(buf, p + 46, nameLength));
      const icon = /([^/]+)\.svg$/.exec(name);
      if (icon) {
        entries.set(icon[1], {
          method: view.getUint16(p + 10, true),
          size: view.getUint32(p + 20, true),
          offset: view.getUint32(p + 42, true),
        });
      }
      p += 46 + nameLength + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
    }
    return { buf, view, entries };
  }

  async svgFor(name) {
    const pack = await this.pack;
    const entry = pack?.entries.get(name);
    if (!entry) return null;
    entry.svg ??= this.inflate(pack, entry).catch(() => null);
    return entry.svg;
  }

  async inflate({ buf, view }, { method, size, offset }) {
    const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
    let bytes = new Uint8Array(buf, start, size);
    if (method === 8) {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    } else if (method !== 0) {
      return null;
    }
    return sized(new TextDecoder().decode(bytes));
  }
};
