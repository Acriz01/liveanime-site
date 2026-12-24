/* LiveAnime website. SPDX-License-Identifier: MIT, (c) 2026 Acriz Lu */
(() => {
  "use strict";

  /* Where the buttons lead. As long as an address is empty, the button opens the page "in progress".
     When LiveAnime is public, fill in the first two; the download then always fetches the newest release,
     as long as every release contains a file called LiveAnime.zip:
       download: "https://github.com/Acriz01/LiveAnime/releases/latest/download/LiveAnime.zip",
       project:  "https://github.com/Acriz01/LiveAnime",
       report:   "report/LiveAnime.pdf",                                                                        */
  const LINKS = { download: "", project: "", report: "" };

  // The characters at the top: which part of the picture stays in view on the wallpaper (0..1 across and down), and two colours.
  const PEOPLE = [
    { id: "snow", focus: [.5, .14], colours: ["#2f6dff", "#a9bcff"] },
    { id: "embers", focus: [.5, .10], colours: ["#ff8a1f", "#ffd27a"] },
    { id: "gold", focus: [.5, .12], colours: ["#ff5fa8", "#ffc46b"] },
    { id: "neon", focus: [.4, .3], colours: ["#6a4dff", "#ffcf2e"] },
    { id: "meteor", focus: [.6, .1], colours: ["#2456ff", "#ffe0a0"] },
  ];
  const SHOTS = ["neon", "meteor", "dawn", "manga", "maple", "petals", "embers", "gold", "snow"], WIDE = "neon";
  const MOODS = [["plain", "#ff7a3c", "#7fa0c8"], ["snow", "#3f6fd8", "#c7d8ff"], ["rose", "#c2183a", "#ff9b5c"], ["eyes", "#d9a53a", "#5a2a6e"],
    ["wings", "#ffcf7a", "#8a6a3a"], ["storm", "#5aa0ff", "#cfe6ff"], ["comic", "#8a93b8", "#e6eaff"], ["pixel", "#ff6a3a", "#4a7bd0"]];
  const SHEETS = ["bg", "back", "body", "face", "front", "arm"], STICKERS = ["cat", "maple", "pink"];
  // Pictures made of dots: # bright, + soft, anything else dark.
  const ICONS = {
    folder: [".............", ".#####.......", "#.....#......", "#......######", "#.....+.....#", "#.....+.....#", "#...+.+.+...#", "#....+++....#", "#.....+.....#", "#...........#", "#..+++++++..#", "#...........#", ".###########."],
    lock: ["....#####....", "...#.....#...", "...#.....#...", "...#.....#...", ".###########.", "#...........#", "#....+++....#", "#....+++....#", "#.....+.....#", "#.....+.....#", "#...........#", "#...........#", ".###########."],
    play: [".###########.", "#...........#", "#...........#", "#...++......#", "#...++++....#", "#...++++++..#", "#...+++++++.#", "#...++++++..#", "#...++++....#", "#...++......#", "#...........#", "#...........#", ".###########."],
    plus: ["#####....+...", "#...#....+...", "#...#..+++++.", "#...#....+...", "#####....+...", ".............", ".............", ".............", "#####..#####.", "#...#..#...#.", "#...#..#...#.", "#...#..#...#.", "#####..#####."],
  };

  const $ = (id) => document.getElementById(id), root = document.documentElement;
  const make = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, query = new URLSearchParams(location.search);
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* not allowed */ } } };

  /* ---------------------------------------------------------------- language */
  const known = Object.keys(TEXT);
  function wanted() {
    for (const one of [query.get("lang"), store.get("language"), ...(navigator.languages || [navigator.language])]) {
      if (!one) continue;
      if (known.includes(one)) return one;
      const l = one.toLowerCase();
      if (l.startsWith("zh")) return /hans|cn|sg|my/.test(l) ? "zh-Hans" : "zh-Hant";
      const found = known.find((k) => l.startsWith(k));
      if (found) return found;
    }
    return "en";
  }
  let language = wanted();
  const T = (key) => TEXT[language][key] ?? TEXT.en[key] ?? key;
  function speak(to) {
    language = to; root.lang = to; $("language").value = to;
    document.querySelectorAll("[data-t]").forEach((e) => { e.textContent = T(e.dataset.t); });
    document.querySelectorAll("[data-label]").forEach((e) => e.setAttribute("aria-label", T(e.dataset.label)));
    document.title = T(document.body.classList.contains("soon") ? "soon_title" : "title");
    document.querySelector("meta[name=description]")?.setAttribute("content", T("about"));
    if ($("what")) $("what").textContent = T(["download", "project", "report"].includes(query.get("for")) ? "soon_" + query.get("for") : "soon_other");
    nameThePause(); gliders.forEach((g) => g());
  }
  for (const k of known) $("language").append(make("option", { value: k, textContent: TEXT[k]._name, lang: k }));
  $("language").addEventListener("change", (e) => { store.set("language", e.target.value); speak(e.target.value); });

  document.querySelectorAll("[data-link]").forEach((a) => { a.href = LINKS[a.dataset.link] || "soon.html?for=" + a.dataset.link; });

  /* ---------------------------------------------------------------- the piece of glass that glides to what is chosen */
  const gliders = [];
  function glider(box, chosen, part = (e) => e) {
    const g = make("i", { className: "glide" }); box.append(g);
    const go = () => {
      const e = chosen(), t = e && part(e);
      g.style.setProperty("--on", t ? 1 : 0); if (!t) return;
      let x = 0, y = 0; for (let k = t; k && k !== box; k = k.offsetParent) { x += k.offsetLeft; y += k.offsetTop; }
      for (const [k, v] of [["--x", x], ["--y", y], ["--w", t.offsetWidth], ["--h", t.offsetHeight]]) g.style.setProperty(k, v + "px");
    };
    gliders.push(go); new ResizeObserver(go).observe(box); return go;
  }

  /* ---------------------------------------------------------------- animations: they run while they can be seen, and only if wanted */
  let moving = !calm;
  const seen = new Set();
  function video(src, poster) {
    const v = make("video", { muted: true, loop: true, playsInline: true, preload: "none", disablePictureInPicture: true });
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.tabIndex = -1;
    if (poster) v.poster = poster;
    v.src = src;
    return v;
  }
  const play = (v) => { seen.add(v); if (moving) v.play().catch(() => { /* a browser that saves power */ }); else v.preload = "auto"; };
  const rest = (v) => { seen.delete(v); v.pause(); };
  const watch = (elements, options, act) => { const w = new IntersectionObserver((list) => list.forEach((e) => act(e.target, e.isIntersecting, e)), options); elements.forEach((e) => w.observe(e)); return w; };
  function nameThePause() { const b = $("pause"); if (b) { b.setAttribute("aria-label", T(moving ? "pause" : "resume")); b.title = T(moving ? "pause" : "resume"); b.setAttribute("aria-pressed", !moving); } }
  function move(on) {
    moving = on; if (wall) wall.moving = on;
    seen.forEach((v) => (on ? v.play().catch(() => {}) : v.pause()));
    document.querySelectorAll("#stickers img").forEach((i, k) => { i.src = `media/sticker-${STICKERS[k]}${on ? "" : "-still"}.webp`; });
    nameThePause();
  }

  /* ---------------------------------------------------------------- the wallpaper */
  /* A page opened from the disk may not read its own videos into WebGL. local-media.js (not in the repository) holds
     copies that it may read, so that the page can be looked at with a double-click. */
  const LOCAL = location.protocol === "file:";
  const loadLocal = () => new Promise((done) => { if (!LOCAL) return done({}); const s = make("script", { src: "local-media.js", onload: () => done(window.LOCAL_MEDIA || {}), onerror: () => done({}) }); document.head.append(s); });
  let wall = null, blob = {}, wish = null;
  const papers = {};
  function paper(name, focus, colours) {                   // one wallpaper, made when it is first wanted
    return papers[name] ??= (() => {
      const p = { focus, colours, video: video(blob[`media/wall-${name}.mp4`] || `media/wall-${name}.mp4`) };
      p.video.preload = "auto"; p.start = () => play(p.video); p.stop = (next) => { if (next !== p) rest(p.video); };
      return p;
    })();
  }
  function hang(name, focus, colours) {
    wish = [name, focus, colours]; root.style.setProperty("--tint", colours[1]);
    if (wall) wall.show(paper(...wish));
  }
  const hangPerson = (p) => hang(p.id, p.focus, p.colours);
  async function build() {
    for (const [path, data] of Object.entries(await loadLocal())) {
      const [head, body] = data.split(","), bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
      blob[path] = URL.createObjectURL(new Blob([bytes], { type: head.slice(5).split(";")[0] }));
    }
    try {
      const first = paper(...wish);
      window.wall = wall = new Wall($("wall"), first, { onslow: () => Glass.simple() });
      wall.moving = moving; first.start();
    } catch (e) { root.classList.add("no-gl"); console.info("LiveAnime: the page is shown without the dots.", e.message); }
  }

  /* The animation on the big card. The new one develops out of dots. */
  function swap(frame, v) {
    const old = [...frame.querySelectorAll(":scope > video")];
    if (old.at(-1) === v) return;
    frame.wanted = v;
    const show = () => {
      if (frame.wanted !== v) return;
      v.classList.toggle("coming", old.length > 0); old.length ? old.at(-1).after(v) : frame.prepend(v); play(v);
      if (!moving && v.duration && v.poster.includes("thumb-")) { v.removeAttribute("poster"); v.currentTime = v.duration * .55; }      // standing still: a moment with the effects in view
      const done = () => { if (frame.wanted !== v || !v.isConnected) return; v.classList.remove("coming"); frame.querySelectorAll(":scope > video").forEach((o) => { if (o !== v) { rest(o); o.remove(); } }); };
      v.onanimationend = done; setTimeout(done, 3000);     // the timer for browsers without the animation
    };
    if (!old.length) return show();
    v.preload = "auto"; v.readyState >= 2 ? show() : (v.addEventListener("loadeddata", show, { once: true }), v.load());
  }

  const cover = (e) => { const g = Glass.sheet({ rim: 24, bend: 10, frost: 0 }); g.classList.add("clear"); e.append(g); };

  /* ---------------------------------------------------------------- start: the page "in progress" */
  if (document.body.classList.contains("soon")) {
    const v = video("media/neon.mp4", "media/neon.webp"); v.style.objectPosition = "34% 30%";
    $("star").append(v); cover($("star")); play(v); speak(language); hangPerson(PEOPLE[3]); build(); Glass.lay(); return;
  }

  /* ---------------------------------------------------------------- the top */
  let person = 0;
  const clips = {}, star = $("star"), original = make("img", { alt: "", decoding: "async" });
  $("before").prepend(original); [$("before"), star, $("mood")].forEach(cover);
  function choose(i) {
    const p = PEOPLE[i]; person = i;
    [...$("people").querySelectorAll("button")].forEach((b, k) => b.setAttribute("aria-pressed", k === i));
    const v = clips[p.id] ??= video(`media/${p.id}.mp4`, `media/${p.id}.webp`);
    for (const e of [v, original]) e.style.objectPosition = `${p.focus[0] * 100}% ${p.focus[1] * 100}%`;
    original.src = `media/${p.id}-still.webp`; swap(star, v); hangPerson(p); glidePeople();
  }
  const tile = (picture, act, ...more) => { const f = make("span", { className: "face" }), b = make("button", { type: "button" }, f, ...more); f.style.backgroundImage = `url(${picture})`; b.addEventListener("click", act); return b; };
  PEOPLE.forEach((p, i) => { const b = tile(`media/face-${p.id}.webp`, () => choose(i)); b.setAttribute("aria-label", String(i + 1)); $("people").append(b); });
  const glidePeople = glider($("people"), () => $("people").querySelector("[aria-pressed=true]"), (b) => b.firstElementChild);
  choose(0);
  watch([star], {}, (_, on) => { const v = star.querySelector("video"); on ? play(v) : rest(v); });
  $("pause").addEventListener("click", () => move(!moving));

  /* ---------------------------------------------------------------- examples */
  const wallOfCards = $("examples"), numbers = wallOfCards.querySelector(".numbers");
  for (const id of SHOTS) {
    const slider = make("input", { type: "range", min: 0, max: 100, value: 100, step: .1 }); slider.dataset.label = "compare";
    const words = make("span"); words.dataset.t = "c_" + id;
    const label = make("figcaption", { className: "label" }, Glass.sheet({ rim: 20, bend: 26, frost: 2.5 }), words);
    const knob = make("div", { className: "knob" }, Glass.sheet({ rim: 17, bend: 30, frost: 0 }));
    knob.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 34 20"><path d="M11 4 5 10l6 6M23 4l6 6-6 6"/></svg>');
    const v = video(`media/${id}.mp4`), shot = make("figure", { className: "card pic shot" + (id === WIDE ? " wide" : "") }, make("img", { src: `media/${id}-still.webp`, alt: "", loading: "lazy", decoding: "async" }), v, make("div", { className: "cut" }, knob), label, slider);
    const set = (x) => { shot.style.setProperty("--x", x + "%"); slider.value = x; };
    slider.addEventListener("input", () => { shot.dataset.touched = 1; set(Number(slider.value)); });
    shot.start = () => {                                   // once: the animation is wiped over the original
      if (shot.dataset.shown) return;
      shot.dataset.shown = 1;
      const from = performance.now(), last = 24;
      const step = (now) => {
        if (shot.dataset.touched) return;
        const u = Math.min(1, (now - from) / 1500), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
        set(100 + (last - 100) * e); if (u < 1) requestAnimationFrame(step);
      };
      calm ? set(50) : requestAnimationFrame(step);
    };
    v.after(Object.assign(Glass.sheet({ rim: 24, bend: 10, frost: 0 }), { className: "lens clear" })); numbers.before(shot);
  }
  const shots = document.querySelectorAll(".shot");
  watch(shots, { rootMargin: "240px 0px" }, (s, near) => { const v = s.querySelector("video"); if (near) { v.poster ||= v.src.replace(".mp4", ".webp"); play(v); } else rest(v); });
  watch(shots, { threshold: .4 }, (s, on) => { if (on) { const v = s.querySelector("video"), go = () => s.start(); v.readyState >= 2 || !moving ? go() : v.addEventListener("loadeddata", go, { once: true }); } });

  /* ---------------------------------------------------------------- one picture, eight looks */
  const FIRST = 2, reel = {}, frame = $("mood");
  let mood = FIRST, place = "top";
  const hangMood = () => hang("mood-" + MOODS[mood][0], [.5, .12], MOODS[mood].slice(1));
  function look(i) {
    const id = MOODS[i][0]; mood = i;
    [...$("tiles").querySelectorAll("button")].forEach((b, k) => b.setAttribute("aria-pressed", k === i));
    swap(frame, reel[id] ??= video(`media/mood-${id}.mp4`, id === MOODS[FIRST][0] ? `media/mood-${id}.webp` : `media/thumb-${id}.webp`));
    if (place === "moods") hangMood();
    glideMoods();
  }
  MOODS.forEach(([id], i) => { const name = make("span"); name.dataset.t = "m_" + id; $("tiles").append(tile(`media/thumb-${id}.webp`, () => look(i), name)); });
  const glideMoods = glider($("tiles"), () => $("tiles").querySelector("[aria-pressed=true]"), (b) => b.firstElementChild);
  look(FIRST);
  watch([frame], { rootMargin: "200px 0px" }, (_, near) => { const v = frame.querySelector("video"); near ? play(v) : rest(v); });

  /* ---------------------------------------------------------------- layers */
  const pile = make("div", { className: "pile" }), deck = $("deck"), whole = video("media/layers.mp4", "media/layers.webp");
  SHEETS.forEach((id, i) => {
    const name = make("span"); name.dataset.t = "p_" + id;
    const sheet = make("div", { className: "sheet" }, make("img", { src: `media/plate-${id}.webp`, alt: "", loading: "lazy", decoding: "async" }), name);
    sheet.style.setProperty("--i", i); pile.append(sheet);
  });
  pile.append(make("div", { className: "whole" }, whole)); deck.append(pile);
  let own = false, spread = 0, target = 0;
  const pull = () => {
    spread += (target - spread) * .14; if (Math.abs(target - spread) < .002) spread = target;
    deck.style.setProperty("--s", spread.toFixed(4)); if (!own) $("spread").value = spread * 100; $("spread").style.setProperty("--done", $("spread").value + "%");
    if (spread !== target) requestAnimationFrame(pull); else pull.on = false;
  };
  const aim = (s) => { target = s; if (!pull.on) { pull.on = true; requestAnimationFrame(pull); } };
  $("spread").addEventListener("input", (e) => { own = true; aim(e.target.value / 100); });
  const follow = () => { if (own) return; const b = deck.getBoundingClientRect(), u = (innerHeight * .86 - (b.top + b.height * .5)) / (innerHeight * .46); aim(Math.min(1, Math.max(0, u))); };
  addEventListener("scroll", follow, { passive: true }); addEventListener("resize", follow);
  watch([deck], { rootMargin: "200px 0px" }, (_, near) => { near ? play(whole) : rest(whole); });

  /* ---------------------------------------------------------------- what it can do */
  document.querySelectorAll("[data-icon]").forEach((e) => {
    const rows = ICONS[e.dataset.icon], n = rows.length;
    e.innerHTML = `<svg viewBox="0 0 ${n * 10} ${n * 10}" aria-hidden="true">${rows.flatMap((row, y) => [...row].map((k, x) => `<circle cx="${x * 10 + 5}" cy="${y * 10 + 5}" r="${k === "#" ? 4.3 : k === "+" ? 4.3 : 1.6}" fill="${k === "#" ? "#fff" : k === "+" ? "var(--tint)" : "rgb(255 255 255 / .28)"}"/>`)).join("")}</svg>`;
  });
  STICKERS.forEach((id) => $("stickers").append(make("img", { src: `media/sticker-${id}${moving ? "" : "-still"}.webp`, width: 232, height: 232, alt: "", loading: "lazy", decoding: "async" })));

  /* ---------------------------------------------------------------- where on the page: the wallpaper and the bar follow */
  const links = [...$("menu").querySelectorAll("a")], glideMenu = glider($("menu"), () => $("menu").querySelector("[aria-current]"));
  const PAPER = { top: () => hangPerson(PEOPLE[person]), examples: () => hangPerson(PEOPLE[3]), moods: hangMood, layers: () => hang("layers", [.5, .1], ["#3f7bd8", "#ffc46b"]), facts: () => hangPerson(PEOPLE[4]), get: () => hangPerson(PEOPLE[person]) };
  watch(Object.keys(PAPER).map($), { rootMargin: "-50% 0px -50% 0px" }, (s, on) => {
    if (!on || place === s.id) return;
    place = s.id; PAPER[place]();
    links.forEach((a) => (a.hash === "#" + place ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); glideMenu();
  });

  build(); speak(language); follow(); Glass.lay(); nameThePause();
  document.fonts?.ready.then(() => gliders.forEach((g) => g()));
})();
