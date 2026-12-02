const { Plugin } = require('obsidian');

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

module.exports = class HugeiconsPlugin extends Plugin {
  onload() {
    this.patch(window);
    this.registerEvent(this.app.workspace.on('window-open', (_ww, win) => this.patch(win)));
    this.sweep(document);
    this.app.workspace.onLayoutReady(() => this.sweep(document));
  }

  patch(win) {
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
};
