// Ratty Rumble's pictures, all drawn here: a wood table at the Ratty, the donuts around it, and the rat in the middle.
// Everything is painted small and scaled up, in the same soft-shaded pixels as Bruno.
const Art = (() => {
  const mk = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });
  const noise = (x, y) => { const n = Math.sin(x * 12.99 + y * 78.23) * 43758.5; return n - Math.floor(n); };
  const FUR = ["#d9cdc2", "#b6a79b", "#96867c", "#776761", "#594c4b", "#3f3437", "#281f24"], PALE = ["#fff4e6", "#f0dfcf", "#dcc5b4", "#bda394", "#967c72"], PINK = ["#ffd3c8", "#f6aba0", "#df8a84", "#bb686a", "#8f4c53"];
  const ICING = [["#ffb3cd", "#f58bb0", "#d5608d"], ["#a5694a", "#7d4730", "#572d1e"], ["#fff6e2", "#f2e0bd", "#d3b684"], ["#a9e2ee", "#73c4d8", "#4795af"], ["#c2e7a4", "#93ca74", "#649c4c"], ["#dcc0f5", "#b993e2", "#8a64b8"], ["#ffc98a", "#f7a14e", "#cc7228"], ["#ff9b8e", "#e85f55", "#b33a39"], ["#fff09a", "#f3d050", "#c99d26"], ["#e2b27a", "#c98d4d", "#96612d"]];
  const DOTS = ["#ffffff", "#ffe08a", "#7fd8e8", "#9be08a", "#ff9ab8"];

  // ---- the donuts: share is how much is left, 0 to 1 ----
  const donuts = new Map();
  function donut(icing, R, share) {
    const id = [icing, R, share.toFixed(3)].join(); if (donuts.has(id)) return donuts.get(id);
    const ry = Math.round(R * .8), deep = Math.max(2, Math.round(R * .26)), w = R * 2 + 5, h = ry * 2 + deep + 5, c = mk(w, h), g = c.getContext("2d"), cx = R + 2, cy = ry + 2, [hi, mid, low] = ICING[icing];
    const ring = (x, y) => { const q = Math.hypot((x - cx) / R, (y - cy) / ry); return q <= .985 && q >= .3 ? q : 0; };
    let cut = 1e9;
    if (share < .999) { const xs = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ring(x, y)) xs.push(x); xs.sort((a, b) => a - b); cut = share <= 0 ? -1e9 : xs[Math.floor(xs.length * share)] + 1; }
    const tooth = Math.max(4, R * .52), edge = y => cut + 1 - Math.sqrt(Math.max(0, 1 - ((((y - cy + tooth * 20) % tooth) / tooth) * 2 - 1) ** 2)) * tooth * .55, kept = (x, y) => x < edge(y), put = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // the side of the dough
      let on = false; for (let k = 1; k <= deep; k++) if (ring(x, y - k) && kept(x, y - k)) on = true;
      if (on) put(x, y, x < cx - R * .4 ? "#c98a4a" : "#a9682f");
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.hypot((x - cx) / R, (y - cy) / ry) < .3 && kept(x, y)) put(x, y, y < cy ? "#7a4722" : "#59311a"); // the hole
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const q = ring(x, y); if (!q || !kept(x, y)) continue;
      const a = Math.atan2(y - cy, x - cx), wave = .87 + Math.sin(a * 7 + icing) * .045, glaze = q < wave && q > .37 + Math.sin(a * 5) * .03, round = 1 - Math.abs(q - .65) / .35, light = round * .75 - (x - cx) / R * .3 - (y - cy) / ry * .45;
      let col = glaze ? light > .62 ? hi : light > .1 ? mid : low : light > .1 ? "#e6b06a" : "#c98a4a";
      if (glaze && noise(x * 3.1 + icing, y * 2.3) > .9 && round > .3) col = DOTS[Math.floor(noise(y + 5, x + icing) * 5)];
      if (edge(y) - x < 2.2) col = edge(y) - x < 1.1 ? "#d8a765" : "#ffe6b4"; // where he bit it
      put(x, y, col);
    }
    outline(c, "#3a1b0e"); donuts.set(id, c); return c;
  }
  function outline(c, col) {
    const g = c.getContext("2d"), { width: w, height: h } = c, im = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && im[(y * w + x) * 4 + 3] > 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
  }

  // ---- the rat: built from round parts in three dimensions, so he can turn to face anyone at the table ----
  // turn: which way he faces, 0 toward us, a quarter turn (PI / 2) to the right, PI away from us. open: 0 shut to 1 wide
  const rats = new Map(), STEPS = 24;
  function rat(z, open, turn, blink, puff) {
    const o = Math.round(open * 20) / 20, k = ((Math.round(turn / Math.PI / 2 * STEPS) % STEPS) + STEPS) % STEPS, id = [z, o, k, blink, puff].join(); if (rats.has(id)) return rats.get(id);
    const N = Math.ceil(96 * z), c = mk(N, N), g = c.getContext("2d"), X = N / 2, Y = N * .54, cos = Math.cos(k / STEPS * Math.PI * 2), sin = Math.sin(k / STEPS * Math.PI * 2), todo = [], TILT = .3; // we look down at him a little
    // x: his side to side, y: down, d: out in front of him. bias settles which part covers which
    const spot = (x, y, d) => ({ x: X + (x * cos + d * sin) * z, y: Y + (y + (d * cos - x * sin) * TILT) * z, near: d * cos - x * sin - y * .3 });
    const add = (x, y, d, bias, draw) => { const p = spot(x, y, d); todo.push({ near: p.near + bias, draw: () => draw(p) }); };
    function part(x, y, d, rx, ry, rd, shade = 0, ramp = FUR, bias = 0) {
      add(x, y, d, bias, p => {
        const w = Math.sqrt((rx * cos) ** 2 + (rd * sin) ** 2) * z, h = Math.sqrt(ry * ry + (((rd * cos) ** 2 + (rx * sin) ** 2)) * TILT * TILT * .6) * z, long = ramp.length > 5;
        for (let py = Math.ceil(p.y - h); py <= p.y + h; py++) for (let px = Math.ceil(p.x - w); px <= p.x + w; px++) {
          const n = (px - p.x) / w, m = (py - p.y) / h, r2 = n * n + m * m; if (r2 > 1) continue;
          const lit = -n * .34 - m * .62 + Math.sqrt(1 - r2) * .62, coat = (noise(Math.round((px - p.x) / 2), Math.round(py - p.y)) - .5) * .13; let t = (1 - lit) * (long ? 5.2 : 3.4) + coat * 3.6 + shade - .2; if (r2 > .72 && n * .5 + m > .1) t += long ? 1.4 : .8;
          g.fillStyle = ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(t)))]; g.fillRect(px, py, 1, 1);
        }
      });
    }
    const flat = (x, y, d, rx, ry, rd, col, bias = 0) => add(x, y, d, bias, p => { const w = Math.max(.6, Math.sqrt((rx * cos) ** 2 + (rd * sin) ** 2) * z), h = ry * z; for (let py = Math.ceil(p.y - h); py <= p.y + h; py++) for (let px = Math.ceil(p.x - w); px <= p.x + w; px++) { const q = ((px - p.x) / w) ** 2 + ((py - p.y) / h) ** 2; if (q > 1) continue; g.fillStyle = typeof col === "string" ? col : q > .66 ? col[1] : col[0]; g.fillRect(px, py, 1, 1); } });
    const dot = (x, y, d, w, h, col, bias = 0) => add(x, y, d, bias, p => { g.fillStyle = col; const ww = Math.max(1, Math.round(w * z)), hh = Math.max(1, Math.round(h * z)); g.fillRect(Math.round(p.x - ww / 2), Math.round(p.y - hh / 2), ww, hh); });

    const hy = -9 - o * 3, big = 1 + o * .1, sy = hy + 6, mw = 3 + o * 10, mh = .6 + o * 13, my = sy + 3.6 + mh * .86;
    for (let i = 0; i < 15; i++) { const t = i / 14; part(Math.sin(t * 4.2) * 7 * t, 28 - t * t * 7, -13 - t * 21, 2.9 - t * 1.6, 2.7 - t * 1.4, 2.9 - t * 1.6, .3, PINK); }
    for (const s of [-1, 1]) {
      part(s * 13, 25, 1, 8, 7, 9, s > 0 ? .8 : .6); part(s * 10, 32, 11, 5.5, 3, 7, .1, PINK, 2);
      part(s * 15 * big, hy - 14 * big, -2, 9.5, 9.5, 4, s > 0 ? .5 : -.1, FUR, -1); part(s * 15 * big, hy - 13.4 * big, -.4, 6, 6.2, 3, .3, PINK, -1.7);
      part(s * 10 * big, hy + 5, 7, 7 * big, 6 * big, 7, s > 0 ? .4 : 0); part(s * 14, 13 - o * 5, 5, 4.2, 6.5, 5, .5); part(s * (11 + o * 5), 13 - o * 12, 13, 3.7, 3.4, 3.7, 0, PINK, 3);
      const facing = Math.cos(k / STEPS * Math.PI * 2 + s * .5); // each eye sits a little to its side, and goes out of sight as he turns
      if (facing > .16) { const w = 4.4 * Math.min(1, facing + .25), ex = s * 8.5, ey = hy - 4 - o - 14 * TILT, b = 12; if (blink) dot(ex, ey, 15, w + .6, 1.2, "#1c0f12", b); else { dot(ex, ey, 15, w, 5.4, "#1c0f12", b); dot(ex - .5, ey - 1.5, 15, 1.7, 1.7, "#ffffff", b + 1); if (o > .55) dot(ex, ey - 3 + (o - .55) * 2, 15, w + 2, 1.6 + (o - .55) * 4, FUR[3], b + 2); } }
      if (Math.cos(k / STEPS * Math.PI * 2 + s * 1.1) > -.35) for (const q of [-1, 0, 1]) add(s * 8, sy + q * 1.6, 17, 6, () => { for (let t = 0; t < 10; t++) { const p = spot(s * (7 + t * 1.15), sy + q * (1.6 + t * .34) - o * t * .12, 17 - t * .5); g.fillStyle = t > 6 ? "#a8978c" : "#efe2d3"; g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); } });
    }
    part(0, 14 - puff * .6, 0, 18 + puff * .6, 18, 16, .1); part(0, 18, 6, 11.5, 13, 11.5, -.2, PALE);
    part(0, hy, 3, 18.5 * big, 15.5 * big, 16.5 * big, -.1); part(0, sy - 1, 14, 9.2 + o * 1.4, 6.6, 10, -.3, PALE, 3);
    if (o > .04) { part(0, my + 1.8, 10 + o * 2, mw + 2.4, mh + 2.4, 9 + o * 4, .4, FUR, 4); flat(0, my, 14 + o * 2, mw, mh, 7 + o * 5, ["#2f0c15", "#6d1c2a"], 3.4); if (o > .2) flat(0, my + mh * .5, 15, mw * .66, mh * .46, 6, "#d9646f", 9); if (o > .3) dot(0, my + mh - 1.4 - o, 19, 5 * Math.max(.4, Math.abs(cos)), 2 + o * 2, "#f3e4c0", 11); }
    if (cos > -.45) { const th = 3.4 + o * 3.4, w = 6 * Math.max(.45, Math.abs(cos)); dot(0, sy + 2.4 + th / 2 - 2, 21, w, th, "#fffaf0", 5); if (cos > .5 && z > .55) dot(0, sy + 2.4 + th / 2 - 2, 21.2, .7, th, "#8a6a52", 5.4); }
    part(0, sy - 5, 22, 3.6, 2.8, 3.4, -.2, PINK, 4);
    todo.sort((a, b) => a.near - b.near).forEach(t => t.draw());
    outline(c, "#22151a"); if (rats.size > 900) rats.clear(); rats.set(id, c); return c;
  }

  // ---- the room: beige walls, a plank floor and a round table, like the Ratty ----
  function room(w, h, t) {
    const c = mk(w, h), g = c.getContext("2d"), R = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); };
    const floor = Math.round(Math.max(h * .16, Math.min(t.y - t.ry - 8, h * .36)));
    R(0, 0, w, floor, "#b5aca0"); for (let y = 0; y < floor; y += 2) for (let x = 0; x < w; x += 2) if (noise(x, y) > .82) R(x, y, 2, 2, "#b0a69a");
    const rail = floor - Math.round(floor * .27), pane = (x, ww) => { for (const [k, col] of [[0, "#cdc5b9"], [1, "#9a9084"]]) { R(x + k, 8 + k, ww, 1, col); R(x + k, rail - 9 + k, ww, 1, col); R(x + k, 8 + k, 1, rail - 17, col); R(x + ww + k, 8 + k, 1, rail - 17, col); } };
    const door = Math.round(w / 2 + w * .27); for (let x = -30; x < w; x += 104) if (x + 88 < door - 8 || x > door + 46) pane(x, 86);
    R(0, rail, w, 3, "#e9e4da"); R(0, rail + 3, w, 1, "#8f8578"); R(0, floor - 8, w, 7, "#e4ded3"); R(0, floor - 8, w, 1, "#f6f2ea"); R(0, floor - 1, w, 1, "#6e6052");
    { const top = Math.max(4, floor - 78), dh = floor - top; R(door - 4, top - 4, 46, dh + 4, "#ece7de"); R(door, top, 38, dh, "#ffe9b8"); for (let k = 0; k < 6; k++) R(door + 3, top + dh * .45 + k * 5, 14, 1, "#e2b676"); R(door + 17, top - 1, 22, dh + 2, "#1d3140"); R(door + 17, top - 1, 1, dh + 2, "#0f1d28"); R(door + 25, top + 11, 6, 13, "#9fc0c4"); R(door + 26, top + 10, 4, 15, "#9fc0c4"); R(door + 20, top + dh * .5, 1, 9, "#c4ad7d"); if (top > 16) { R(door + 9, top - 15, 20, 8, "#f1ece2"); R(door + 11, top - 13, 16, 4, "#c8202f"); R(door + 13, top - 12, 2, 2, "#f1ece2"); R(door + 17, top - 12, 2, 2, "#f1ece2"); R(door + 22, top - 12, 2, 2, "#f1ece2"); } }
    const PLANK = ["#a57a55", "#9c724e", "#ad835c", "#956b48", "#a27750"]; // planks, wider toward us
    for (let y = floor, k = 0; y < h; k++) { const ph = 5 + Math.floor((y - floor) / (h - floor) * 9); let x = -Math.floor(noise(k, 3) * 90); while (x < w) { const len = 60 + noise(x, k) * 80, col = PLANK[Math.floor(noise(k * 7, x) * 5)]; R(x, y, len, ph, col); for (let n = 0; n < 5; n++) { const gx = x + noise(n, x + k) * len, gy = y + 1 + Math.floor(noise(x, n + k) * (ph - 1)); R(gx, gy, 8 + noise(gx, n) * 20, 1, n % 2 ? "#8c6340" : "#b58c64"); } R(x + len - 1, y, 1, ph, "#7a5536"); x += len; } R(0, y + ph - 1, w, 1, "#805a3a"); y += ph; }
    g.globalAlpha = .34; g.fillStyle = "#2b130a"; g.beginPath(); g.ellipse(t.x + 4, t.y + t.ry * .34 + 14, t.rx * 1.03, t.ry * 1.02, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    return { c, floor };
  }
  function chair(g, x, y, s) { // a black ladder-back chair, behind the table
    const R = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))); };
    for (const a of [-15, 12]) { R(a, -46, 3, 56, "#1c1a1d"); R(a, -46, 1, 56, "#45414a"); }
    for (let k = 0; k < 4; k++) { R(-13, -44 + k * 10, 26, 5, "#232025"); R(-13, -44 + k * 10, 26, 1, "#4d4853"); }
  }
  function table(t) {
    const pad = 4, side = Math.max(6, Math.round(t.rx * .075)), w = t.rx * 2 + pad * 2, h = t.ry * 2 + side + pad * 2, c = mk(w, h), g = c.getContext("2d"), cx = w / 2, cy = t.ry + pad;
    const put = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); }, inside = (x, y) => ((x - cx) / t.rx) ** 2 + ((y - cy) / t.ry) ** 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const q = inside(x, y);
      if (q > 1) { if (y > cy && inside(x, y - side) <= 1) { const l = (x - cx) / t.rx; put(x, y, l < -.55 ? "#7b4524" : l > .6 ? "#4a2612" : "#613318"); } continue; }
      if (q > .955) { put(x, y, y < cy ? "#c98850" : "#a5653a"); continue; }
      if (q > .925) { put(x, y, "#7a4223"); continue; }
      const board = Math.floor((y + 40) / (t.ry * .235)), bend = Math.sin(x * .035 + board * 2.1) * 2.2 + Math.sin(x * .011 + board) * 3, grain = noise(Math.floor((x + board * 37) / 13), Math.floor(y + bend)), fine = noise(x, y * 3);
      let v = .5 + (noise(board, 9) - .5) * .5 + (grain - .5) * .5 + (fine - .5) * .1; const shine = Math.max(0, 1 - Math.hypot((x - cx + t.rx * .3) / (t.rx * .75), (y - cy + t.ry * .35) / (t.ry * .6))); v += shine * .42;
      const joint = Math.floor((y + 41) / (t.ry * .235)) !== board; put(x, y, joint ? "#7b4526" : ["#8a4f2b", "#96582f", "#a16235", "#ab6b3c", "#b67846", "#c48955"][Math.max(0, Math.min(5, Math.floor(v * 5.2)))]);
    }
    outline(c, "#2b140a"); return { c, dx: -cx, dy: -cy };
  }
  function napkins(s) { // the napkin holder
    const c = mk(40 * s, 34 * s), g = c.getContext("2d"), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x * s), Math.round(y * s), Math.ceil(w * s), Math.ceil(h * s)); };
    R(10, 3, 15, 9, "#c99a68"); R(12, 1, 11, 4, "#dcb282"); R(10, 8, 15, 2, "#a97a4b"); R(3, 9, 32, 20, "#1f1d21"); R(3, 9, 32, 2, "#4c4853"); R(7, 13, 20, 13, "#e9e6de"); for (const [y, w] of [[15, 14], [18, 10]]) R(17 - w / 2, y, w, 1, "#8d887d"); R(15, 21, 4, 4, "#c8202f"); R(16, 22, 2, 2, "#e9e6de"); R(29, 11, 4, 17, "#8f8a83"); outline(c, "#120c0e"); return c;
  }
  function plate(R) {
    const ry = Math.round(R * .78), c = mk(R * 2 + 5, ry * 2 + 6), g = c.getContext("2d"), cx = R + 2, cy = ry + 2;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const q = Math.hypot((x - cx) / R, (y - cy) / ry), d = Math.hypot((x - cx) / R, (y - 2 - cy) / ry); if (q <= 1) { g.fillStyle = q > .93 ? "#ffffff" : q > .68 ? (y < cy ? "#dfe2e4" : "#f4f3ef") : q > .62 ? "#c3c8cc" : "#eceae5"; g.fillRect(x, y, 1, 1); } else if (d <= 1) { g.fillStyle = "#a9a7a5"; g.fillRect(x, y, 1, 1); } }
    outline(c, "#4a2a18"); return c;
  }
  return { mk, donut, rat, room, table, chair, napkins, plate, ICING };
})();
