/* Liquid glass. Every element with class="lens" becomes a sheet of glass over whatever lies behind it:
 *
 *   rim        the light bends in the rounded edge, so the dots and pictures behind are pulled inwards there
 *   frost      further in they are out of focus, so that text on the glass stays readable
 *   highlight  a thin bright line on the side of the light, and its reflection opposite (site.css); the light
 *              follows the pointer
 *
 * Only browsers with Chromium can bend what is behind an element (backdrop-filter with an SVG filter). Everywhere else,
 * and on computers that are too slow for it, the glass is frosted and keeps its highlights.
 *
 *   data-rim    width of the rounded edge in pixels       data-frost  how far out of focus the middle is
 *   data-bend   how far the light is moved at the edge
 *
 * SPDX-License-Identifier: MIT, (c) 2026 Acriz Lu
 */
(() => {
  "use strict";
  const root = document.documentElement, NS = "http://www.w3.org/2000/svg";
  const chromium = !!navigator.userAgentData?.brands?.some((b) => b.brand === "Chromium");
  const small = matchMedia("(pointer: coarse)").matches;    // on phones only small pieces bend the light
  const solid = matchMedia("(prefers-reduced-transparency: reduce)").matches;
  let bends = chromium && !solid;

  /* How far the light is moved, from the edge (0) to where the glass is flat (1): most at the edge, then less and less, as
     in a rounded edge of thick glass. */
  const SHIFT = Array.from({ length: 257 }, (_, i) => (1 - i / 256) ** 2.3);

  /* The map for a sheet: red and green say where each point takes its light from, blue where the rim is. */
  function chart(w, h, r, rim) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"), im = g.createImageData(w, h), d = im.data;
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) {
      const px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy), deep = r - len - Math.min(Math.max(qx, qy), 0);
      let nx = 0, ny = 0, edge = 0;
      if (deep < rim) {
        const t = Math.max(0, deep / rim), m = SHIFT[Math.min(256, Math.round(t * 256))];
        if (len > 0) { nx = ox / len; ny = oy / len; } else if (qx > qy) nx = 1; else ny = 1;
        nx *= -Math.sign(px) * m; ny *= -Math.sign(py) * m;
        edge = Math.min(1, (1 - t) / .7); edge = edge * edge * (3 - 2 * edge);
      }
      d[k] = 127.5 + 127.5 * nx; d[k + 1] = 127.5 + 127.5 * ny; d[k + 2] = 255 * edge; d[k + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c.toDataURL();
  }

  const defs = document.createElementNS(NS, "svg");
  defs.setAttribute("width", 0); defs.setAttribute("height", 0); defs.setAttribute("aria-hidden", "true"); defs.style.position = "absolute";
  const known = new Map();                                 // sheets of the same size share one filter
  function filter(w, h, r, rim, bend, frost) {
    const key = [w, h, r, rim, bend, frost].join("-");
    if (known.has(key)) return known.get(key);
    const id = "glass-" + known.size, f = document.createElementNS(NS, "filter");
    for (const [k, v] of Object.entries({ id, filterUnits: "userSpaceOnUse", x: 0, y: 0, width: w, height: h, "color-interpolation-filters": "sRGB" })) f.setAttribute(k, v);
    const at = `x="0" y="0" width="${w}" height="${h}"`;
    f.innerHTML = `<feImage href="${chart(w, h, r, rim)}" ${at} preserveAspectRatio="none" result="map"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="map" scale="${bend * 2}" xChannelSelector="R" yChannelSelector="G" result="bent"/>` +
      (frost ? `<feColorMatrix in="map" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0" result="rim"/>` +
        `<feGaussianBlur in="bent" stdDeviation=".55" edgeMode="duplicate" result="fine"/><feComposite in="fine" in2="rim" operator="in" result="edge"/>` +
        `<feGaussianBlur in="bent" stdDeviation="${frost}" edgeMode="duplicate" result="soft"/>` +
        `<feMerge><feMergeNode in="soft"/><feMergeNode in="edge"/></feMerge>` : "");
    defs.append(f); known.set(key, id); return id;
  }

  function cut(el) {
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (!w || !h) return;
    if (!bends || (small && w * h > 30000)) { el.style.backdropFilter = ""; return; }
    const look = getComputedStyle(el), r = Math.min(parseFloat(look.borderTopLeftRadius) || 0, w / 2, h / 2);
    const rim = Math.min(Number(el.dataset.rim) || 28, r, Math.min(w, h) / 2), bend = Number(el.dataset.bend) || 18, frost = Number(el.dataset.frost ?? 6);
    el.style.backdropFilter = `url(#${filter(w, h, r, rim, bend, frost)})${frost ? " saturate(1.45)" : ""}`;
  }
  const sizes = "ResizeObserver" in window ? new ResizeObserver((list) => list.forEach((e) => cut(e.target))) : null;

  window.Glass = {
    /* Turns every lens inside `part` into glass. */
    lay(part = document) {
      if (!defs.isConnected) document.body.append(defs);
      part.querySelectorAll(".lens").forEach((el) => { cut(el); sizes?.observe(el); });
    },
    /* A sheet to put into an element, behind its content. */
    sheet(data = {}) { const i = document.createElement("i"); i.className = "lens"; Object.assign(i.dataset, data); return i; },
    /* For computers that cannot keep up. */
    simple() { if (!bends) return false; bends = false; root.classList.remove("bends"); document.querySelectorAll(".lens").forEach((el) => { el.style.backdropFilter = ""; }); return true; },
  };
  root.classList.toggle("bends", bends); root.classList.toggle("solid", solid);

  /* The light: from the upper left, and it follows the pointer and the page a little. */
  let sun = 135, want = 135, on = false;
  const turn = () => { sun += (want - sun) * .12; root.style.setProperty("--sun", sun.toFixed(1) + "deg"); if (Math.abs(want - sun) > .3) requestAnimationFrame(turn); else on = false; };
  const aim = (a) => { want = a; if (!on) { on = true; requestAnimationFrame(turn); } };
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") aim(135 + (e.clientX / innerWidth - .5) * 90 - (e.clientY / innerHeight - .5) * 40);
    const b = e.target.closest?.(".press"); if (b) { const q = b.getBoundingClientRect(); b.style.setProperty("--at", `${e.clientX - q.left}px ${e.clientY - q.top}px`); }
  }, { passive: true });
  if (small) addEventListener("scroll", () => aim(135 + 40 * Math.sin(scrollY / 420)), { passive: true });
})();
