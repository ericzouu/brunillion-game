// Ratty Rumble, the part in the browser: draws the table and sends what you type. The server checks answers and keeps the rules.
const SERVER = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? `ws://${location.host}/rumble` : "wss://brunillion-bank.vercel.app/api/rumble", FLAVORS = ["Strawberry", "Chocolate", "Vanilla", "Blueberry", "Matcha", "Ube", "Orange", "Cherry", "Lemon", "Maple"];
const TIERS = [["Cub", "#d9c8b2"], ["Scholar", "#6fd0c9"], ["Rare", "#ff7d76"], ["Deep cut", "#c5a2f7"], ["One in a Brunillion", "#f4b528"]];
const $ = id => document.getElementById(id), canvas = $("c"), g = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
const store = (box, k, v) => { try { return v === undefined ? box().getItem(k) : box().setItem(k, v); } catch { return null; } };
const local = () => localStorage, session = () => sessionStorage;
let key = store(session, "rumble-key"); if (!key) { key = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join(""); store(session, "rumble-key", key); }

// ---------- sound ----------
let ac, master, noise, muted = store(local, "brunillion-muted") === "1";
function wake() { if (!ac) { ac = new AudioContext(); master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.createDynamicsCompressor()).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1; } if (ac.state === "suspended") ac.resume(); }
function tone(f, at, len, vol = .2, type = "triangle", to = f) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v).connect(master); o.start(t); o.stop(t + len + .02); }
function crunch(at, vol, freq) { if (!ac) return; const t = ac.currentTime + at, o = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); o.buffer = noise; f.type = "bandpass"; f.frequency.value = freq; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + .12); o.connect(f).connect(v).connect(master); o.start(t, Math.random() * .8); o.stop(t + .15); }
const sfx = {
  right: n => [330, 415, 494, 587, 784].slice(0, n + 1).forEach((f, i) => tone(f, i * .07, .22, .18)), wrong: () => tone(165, 0, .16, .2, "square", 130),
  mine: () => { tone(523, 0, .1, .16); tone(784, .09, .2, .16); }, gain: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .25 + i * .08, .3, .16, "sine")),
  bite: () => { tone(300, 0, .3, .14, "sawtooth", 700); for (let i = 0; i < 5; i++) crunch(.4 + i * .27, i ? .5 : 1.2, i ? 900 : 500); tone(90, .4, .25, .5, "sine", 45); }, out: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .9 + i * .14, .3, .16)),
  win: () => [392, 494, 587, 784, 988].forEach((f, i) => { tone(f, i * .12, .5, .17); tone(f / 2, i * .12, .5, .1); }), beat: () => { tone(76, 0, .11, .5, "sine", 48); tone(64, .15, .12, .35, "sine", 42); },
};
function setMuted(v) { muted = v; $("sound").textContent = v ? "Sound off" : "Sound on"; $("sound").setAttribute("aria-pressed", !v); if (ac) master.gain.setTargetAtTime(v ? 0 : .5, ac.currentTime, .02); store(local, "brunillion-muted", v ? "1" : "0"); }
$("sound").onclick = () => { wake(); setMuted(!muted); }; setMuted(muted);

// ---------- the connection ----------
let ws, room = null, me = null, code = "", joining = null, skew = 0, seen = 0, retry = 600, icing = +(store(local, "rumble-donut") || 0) % 10 || 0;
const now = () => Date.now() + skew, send = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
function connect() { // only while joining or at a table
  if (ws && ws.readyState < 2) return; const w = ws = new WebSocket(SERVER);
  w.onopen = () => { retry = 600; if (joining) send(joining); else if (code) send({ t: "join", code, key, icing, name: $("name").value }); else w.close(); };
  w.onmessage = e => { if (w === ws) receive(JSON.parse(e.data)); };
  w.onclose = () => { if (w !== ws || !joining && !code) return; if (joining) note("Can't reach the table. Trying again…"); else say("Lost the connection. Getting you back…"); setTimeout(connect, retry); retry = Math.min(retry * 1.7, 8000); };
}
let listedAt = -1e9; async function lookUp() { if (code || document.hidden || performance.now() - listedAt < 9000) return; listedAt = performance.now(); try { showTables(await (await fetch("/api/tables")).json()); } catch {} }
setInterval(lookUp, 1000); document.addEventListener("visibilitychange", lookUp);
const note = t => { $("note").textContent = t; }, say = t => { $("say").textContent = t; };
function join(how, c) {
  wake(); const name = $("name").value.trim(); store(local, "brunillion-name", name);
  joining = { t: "join", how, code: c, key, name, icing }; note("Finding your table…"); if (ws && ws.readyState === 1) send(joining); else connect();
}
function receive(m) {
  if (m.t === "no") { joining = null; goHome(); note(m.why); return; }
  if (m.t === "you") { joining = null; note(""); me = m.id; code = m.code; store(session, "rumble-code", code); seen = -1; say(""); history.replaceState(null, "", "?" + code); document.activeElement.blur(); return; }
  if (!code) return;
  if (m.t === "typing") { const p = room && room.players.find(p => p.id === m.id); if (p) { p.typed = m.text; chips(); } return; }
  if (m.t === "room") { const before = room; skew = m.now - Date.now(); room = m; room.players.forEach(p => { if (!shown.has(p.id)) shown.set(p.id, { bites: p.bites, most: p.most }); }); const fresh = seen < 0 ? [] : m.events.filter(e => e.n > seen); seen = Math.max(seen, ...m.events.map(e => e.n), 0); fresh.forEach(happen); update(before); }
}
function goHome() { code = ""; store(session, "rumble-code", ""); room = null; me = null; shown.clear(); act = null; history.replaceState(null, "", location.pathname); update(null); if (ws) ws.close(); listedAt = -1e9; lookUp(); }

// ---------- what just happened ----------
const shown = new Map(); // donuts as drawn: a bite shows when the teeth close, not when the server says so
let act = null, crumbs = [], later = [];
const after = (ms, f) => later.push({ at: performance.now() + ms, f }), who = id => room.players.find(p => p.id === id) || {};
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " or " + a[a.length - 1];
function happen(e) {
  const p = e.id ? who(e.id) : null, mine = e.id === me;
  if (e.kind === "start") { shown.clear(); room.players.forEach(q => shown.set(q.id, { bites: 2, most: 2 })); act = null; said.clear(); say(""); $("answer").value = ""; tone(330, 0, .1, .15); tone(494, .12, .2, .15); }
  if (e.kind === "right") {
    answered(e.id, { text: e.name, tier: e.tier }); pop(p, TIERS[e.tier][0], e.gained === "mend" ? "Donut mended!" : e.gained ? "Extra bite!" : "", TIERS[e.tier][1]); sfx.right(e.tier); if (e.gained) { sfx.gain(); const f = labels.get(e.id) && labels.get(e.id).children[1]; if (f) { f.classList.remove("full"); void f.offsetWidth; f.classList.add("full"); } } shown.set(p.id, { bites: p.bites, most: p.most });
    if (mine) { $("answer").value = ""; say(e.gained === "mend" ? "A full bar mended your donut." : e.gained ? `Your donut now takes ${p.most} bites to finish.` : ""); }
  }
  if (e.kind === "wrong") { if (p) answered(e.id, { text: e.text || "???", wrong: true }); if (mine) { say(e.used ? `${e.name} was already said${e.used === p.name ? " by you" : " by " + e.used}.` : `“${e.text}” isn't on the list.`); $("answer").select(); $("hand").classList.remove("no"); void $("hand").offsetWidth; $("hand").classList.add("no"); sfx.wrong(); } }
  if (e.kind === "bite") {
    act = { id: e.id, at: performance.now(), snap: false }; sfx.bite(); if (!e.left) sfx.out(); if (mine) $("answer").value = "";
    after(1300, () => { if (room && who(e.id).name) pop(who(e.id), e.left ? (mine ? "He got you" : "Chomp!") : mine ? "You're out" : who(e.id).name + " is out", e.left ? `${e.left} ${e.left === 1 ? "bite" : "bites"} left` : "", "#ffb9a8"); });
    say(e.missed.length ? "Still open: " + list(e.missed) : "");
  }
  if (e.kind === "over") { if (e.id === me) sfx.win(); else tone(262, 0, .5, .15); }
}
function pop(p, big, small, color) { const s = seats.get(p.id); if (!s) return; const d = document.createElement("div"); d.className = "pop"; d.style.setProperty("--c", color); d.textContent = big; if (small) { const t = document.createElement("small"); t.textContent = small; d.append(t); } document.body.append(d); const w = d.offsetWidth / 2 + 8; d.style.left = Math.max(w, Math.min(innerWidth - w, s.x * S)) + "px"; d.style.top = (s.y - L.R * 1.9) * S + "px"; setTimeout(() => d.remove(), 1750); }

// ---------- the words around the table ----------
const labels = new Map();
const said = new Map(), boxes = new Map(); let turnNo = 0; // everyone's latest answer stays beside their donut until the question changes
function chips() {
  const r = room, play = r && r.phase === "play"; if (!play) said.clear(); const newest = Math.max(...[...said.values()].map(a => a.no));
  boxes.forEach((b, id) => { if (!play || !seats.has(id)) { b.remove(); boxes.delete(id); } });
  if (play) seats.forEach((s, id) => {
    let a = said.get(id), b = boxes.get(id), typing = r.turn === id && !(a && a.wrong && id === me) ? (id === me ? $("answer").value : s.p.typed) : ""; if (!typing && !a) { if (b) b.hidden = true; return; }
    if (!b) { b = el("div", ""); $("chips").append(b); boxes.set(id, b); } b.hidden = false; b.textContent = typing || a.text;
    b.className = "chip" + (typing ? " typing" : (a.wrong ? " wrong" : "") + (a.no < newest ? " old" : "") + (a.fresh ? " new" : "")); b.style.setProperty("--c", typing || a.wrong ? "" : TIERS[a.tier][1]); if (a && !typing) a.fresh = false;
    const w = b.offsetWidth / 2, h = b.offsetHeight / 2, R = L.r * S, c = Math.cos(s.a), x = s.x * S, y = s.y * S, beside = Math.abs(c) > .3; // inside the ring, clear of the names
    b.style.left = Math.max(w + 8, Math.min(innerWidth - w - 8, beside ? x - Math.sign(c) * (R * .75 + w) : x)) + "px"; b.style.top = (beside ? y - R * .35 : y > L.y * S ? y - R * 1.5 - h : y + R * 1.25 + (innerWidth <= 520 ? 42 : 48) + h) + "px";
  });
}
const answered = (id, a) => said.set(id, { ...a, no: ++turnNo, fresh: true });
function bar(box, pieces, full) { // one piece per answer, in the colour of how rare it was
  while (box.children.length > pieces.length) box.lastChild.remove();
  pieces.forEach(([tier, size], i) => { let b = box.children[i]; if (!b) { b = document.createElement("i"); box.append(b); void b.offsetWidth; } b.style.setProperty("--c", TIERS[tier][1]); b.style.width = size / full * 100 + "%"; });
}
let lobbyTall = 0, askTall = 0;
function update(before) {
  const r = room, play = r && r.phase === "play", mine = play && r.turn === me, self = r && r.players.find(p => p.id === me);
  $("home").hidden = !!r; $("leave").textContent = r ? "Leave" : "Back"; $("lobby").hidden = !r || r.phase !== "lobby"; $("over").hidden = !r || r.phase !== "over"; $("ask").hidden = !play || !r.q; $("hand").hidden = !play || !self; $("where").hidden = $("count").hidden = !play; document.body.classList.toggle("playing", !!play);
  labels.forEach((el, id) => { if (!r || !r.players.some(p => p.id === id)) { el.remove(); labels.delete(id); } });
  if (!r) { chips(); return layout(); }
  r.players.forEach(p => { let el = labels.get(p.id); if (!el) { el = document.createElement("div"); el.append(document.createElement("b"), Object.assign(document.createElement("span"), { className: "fill" })); $("seats").append(el); labels.set(p.id, el); }
    el.className = "seat" + (r.turn === p.id ? " turn" : "") + (p.bites ? "" : " out"); el.children[0].textContent = p.id === me ? "You" : p.name; el.children[1].style.visibility = play && p.bites ? "" : "hidden"; bar(el.children[1], p.pieces, r.full); el.hidden = play && p.late; });
  place();
  if (play && r.q) {
    if ($("q").textContent !== r.q.q && said.size) { const old = [...said]; after(1500, () => { old.forEach(([id, a]) => { if (said.get(id) === a) said.delete(id); }); chips(); }); } // the last answers stay up for a moment
    if ($("q").textContent !== r.q.q || !before || before.phase !== "play") { $("q").textContent = r.q.q; $("ask").classList.remove("new"); void $("ask").offsetWidth; $("ask").classList.add("new"); }
    if (askTall !== $("ask").offsetHeight) { layout(); askTall = $("ask").offsetHeight; }
    $("whose").textContent = "Question " + (r.round || 1); $("kind").textContent = r.open ? "Public" : "Private"; $("tableCode").textContent = r.code; const seated = r.players.filter(p => !p.late); $("left").textContent = seated.filter(p => p.bites).length + "/" + seated.length;
    $("turn").replaceChildren(...mine ? [el("b", "You're up")] : r.turn ? [el("b", who(r.turn).name), " is up"] : ["The rat is eating"]); if (r.turn && !(before && before.turn === r.turn) && /^(Still open|Wait for)/.test($("say").textContent)) say("");
  }
  if (self) { const watching = play && !self.bites; $("answer").disabled = $("form").lastChild.disabled = watching; if (watching) $("answer").value = "";
    $("answer").placeholder = watching ? (self.late ? innerWidth <= 520 ? "In the next game…" : "You're in the next game. Watching…" : "You're out. Watching…") : mine ? "Name one!" : "Think ahead…"; if (mine && !(before && before.turn === me)) { sfx.mine(); say(""); $("answer").focus(); if ($("answer").value) send({ t: "type", text: $("answer").value }); } }
  if (r.phase === "lobby") {
    r.players.forEach(p => shown.set(p.id, { bites: p.bites, most: p.most })); act = null;
    const host = r.host === me, n = r.players.length; $("lobbyKind").textContent = r.open ? "Public table" : "Private table"; $("lobbyCode").textContent = r.code;
    lobbyNote(); $("begin").hidden = !host; $("begin").disabled = n < 2;
  }
  if (!before || before.phase !== r.phase || r.phase === "lobby" && lobbyTall !== $("lobby").offsetHeight) { lobbyTall = $("lobby").offsetHeight; layout(); }
  chips();
  if (r.phase === "over" && !(before && before.phase === "over")) {
    const w = who(r.winner); $("winner").textContent = r.winner === me ? "You won!" : (w.name || "The rat") + " won";
    $("ranks").replaceChildren(...r.players.filter(p => !p.late).sort((a, b) => a.place - b.place).map(p => { const li = document.createElement("li"), a = document.createElement("i"), b = document.createElement("span"), c = document.createElement("i"); a.textContent = p.place; b.textContent = p.id === me ? "You" : p.name; c.textContent = `${p.said} ${p.said === 1 ? "answer" : "answers"}` + (p.best > 0 ? `, best ${TIERS[p.best][0]}` : ""); li.append(a, b, c); return li; }));
    $("answer").blur(); if (!matchMedia("(pointer: coarse)").matches) $("again").focus();
  }
}
function lobbyNote() { const r = room; if (!r || r.phase !== "lobby") return; const n = r.players.length, left = Math.ceil((r.starts - now()) / 1000), text = r.starts ? `${n} at the table. Starts in ${Math.max(0, left)}s.` : n < 2 ? (r.open ? "Waiting for someone to sit down." : "Send friends the code.") : r.host === me ? `${n} at the table.` : `${n} at the table. Waiting for ${who(r.host).name || "the host"} to start.`; if ($("lobbyNote").textContent !== text) $("lobbyNote").textContent = text; }
const el = (tag, text, more) => Object.assign(document.createElement(tag), { textContent: text }, more);
function showTables(m) {
  $("playing").textContent = m.playing ? m.playing + " playing" : ""; if (!m.tables.length) return $("tables").replaceChildren(el("li", "No public tables yet. Press Play now to start one.", { className: "none" }));
  $("tables").replaceChildren(...m.tables.map(t => { const li = el("li", ""), who = el("span", t.name), full = t.n >= t.most; who.append(el("small", `${t.n}/${t.most}, ${t.phase === "lobby" ? "waiting" : "playing"}`)); li.append(el("strong", t.code), who, el("button", full ? "Full" : t.phase === "lobby" ? "Join" : "Watch", { disabled: full, ariaLabel: `Join ${t.name}'s table`, onclick: () => join("", t.code) })); return li; }));
}
// pick a donut
const picks = FLAVORS.map((f, i) => { const b = el("button", "", { type: "button", title: f, ariaLabel: f, onclick: () => pick(i) }), art = Art.donut(i, 11, 1), c = Art.mk(art.width, art.height); b.setAttribute("role", "radio"); c.getContext("2d").drawImage(art, 0, 0); b.append(c); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + 10) % 10); picks[icing].focus(); } }; return b; });
function pick(i) { icing = i; store(local, "rumble-donut", i); $("flavor").textContent = FLAVORS[i]; picks.forEach((b, k) => { b.setAttribute("aria-checked", k === i); b.tabIndex = k === i ? 0 : -1; }); }

$("name").value = store(local, "brunillion-name") || "";
$("how").onclick = () => $("rules").showModal();
document.querySelectorAll("[data-how]").forEach(b => b.onclick = () => join(b.dataset.how, ""));
$("codeForm").onsubmit = e => { e.preventDefault(); const c = $("code").value.trim(); if (c.length === 4) join("", c); else note("A table code has four letters."); };
$("form").onsubmit = e => { e.preventDefault(); const t = $("answer").value.trim(); if (!t || !room) return; if (room.turn !== me) return say("Wait for your turn."); send({ t: "say", text: t }); $("answer").focus(); };
$("answer").oninput = () => { if (room && room.turn === me) said.delete(me); chips(); if (room && room.turn === me) send({ t: "type", text: $("answer").value }); };
$("begin").onclick = () => { wake(); send({ t: "start" }); }; $("again").onclick = () => send({ t: "again" });
$("copy").onclick = async () => { const link = location.origin + location.pathname + "?" + code; try { await navigator.clipboard.writeText(link); $("copy").textContent = "Copied"; } catch { $("copy").textContent = link; } setTimeout(() => $("copy").textContent = "Copy invite link", 2000); };
$("out").onclick = $("leave").onclick = () => { if (room) { send({ t: "leave" }); goHome(); } else location.href = "/"; };

// ---------- drawing ----------
let S = 3, W, H, L, back, wood, plates; const seats = new Map();
function layout() {
  const vv = visualViewport, w = innerWidth, h = vv ? Math.round(vv.height) : innerHeight, short = h < 540; document.body.classList.toggle("short", short);
  $("hand").style.bottom = vv ? Math.max(14, innerHeight - vv.height - vv.offsetTop + 10) + "px" : "";
  S = Math.max(2, Math.round(Math.min(w / 400, h / 290))); W = Math.ceil(w / S); H = Math.ceil(h / S);
  canvas.width = W; canvas.height = H; canvas.style.width = W * S + "px"; canvas.style.height = H * S + "px"; g.imageSmoothingEnabled = false;
  const side = !room && w >= 1060 && h >= 600, wait = room && room.phase === "lobby", _ = document.body.classList.toggle("side", side), asks = $("ask").offsetHeight, top = (wait ? 70 : side ? $("home").firstElementChild.getBoundingClientRect().bottom + 20 : asks ? $("ask").offsetTop + Math.max(asks, short ? 0 : w <= 520 ? 126 : 150) + 14 : short ? 64 : 256) / S, bottom = H - (wait ? $("lobby").offsetHeight + 60 : side ? 60 : short ? 78 : 160) / S, room4 = Math.max(60, bottom - top), rx = Math.round(Math.min(side ? (w - 760) / S / 2 : W * .47, room4 * (short ? .8 : .68))), ry = Math.round(Math.min(room4 / 2, rx * (W < H ? 1.05 : .76)));
  L = { x: Math.round(side ? W / 2 + 10 / S : W / 2), y: Math.round(top + room4 / 2), rx, ry, R: Math.max(9, Math.round(Math.min(rx, ry * 1.25) * .125)) }; L.z = Math.max(.4, Math.min(ry / 78, rx / 105) * .42);
  back = Art.room(W, H, L); wood = Art.table(L); plates = new Map(); place(); chips();
}
const plate = R => { if (!plates.has(R)) plates.set(R, Art.plate(R)); return plates.get(R); };
function place() { // you sit nearest; everyone else goes round clockwise
  if (!L) return; seats.clear(); const all = room ? room.players.filter(p => !p.late || room.phase !== "play") : [], n = all.length, first = Math.max(0, all.findIndex(p => p.id === me)); L.r = n > 7 && W < 260 ? Math.round(L.R * .82) : L.R;
  all.forEach((p, i) => { const a = Math.PI / 2 + ((i - first + n) % n) / n * Math.PI * 2, x = L.x + Math.cos(a) * L.rx * .77, y = L.y + Math.sin(a) * L.ry * .77 - 2; seats.set(p.id, { x, y, a, p }); const el = labels.get(p.id); if (el) { el.style.left = x * S + "px"; el.style.top = (y + L.r * 1.12) * S + "px"; } });
}
let beatAt = 0, facing = 0, drawnAt = 0;
const toward = s => Math.atan2(s.x - L.x, (s.y - L.y) * L.rx / L.ry); // the way to a donut, across the table
function frame(t) {
  requestAnimationFrame(frame); if (!L) return;
  later = later.filter(x => x.at > t || (x.f(), false));
  const r = room, play = r && r.phase === "play", dt = Math.min(.1, (t - drawnAt) / 1000), all = [...seats.values()]; drawnAt = t; let open = 0, rx = L.x, k = 0, blink = t % 3700 < 130, turn = play && r.turn ? seats.get(r.turn) : null, want = 0;
  if (!r) { open = (Math.sin(t / 1400) + 1) / 2 * .9; want = [0, .9, -.7, 1.6, 0, -1.6][Math.floor(t / 1900) % 6]; } // on the menu he looks around an empty table
  else if (play && !act) want = facing;
  if (turn && !act) { k = Math.max(0, Math.min(1, (now() - r.opens) / (r.bites - r.opens))); open = .04 + k * .96; want = toward(turn); blink = blink && k < .6; if (k > .7 && !calm.matches) rx += Math.sin(t / 22) * (k - .7) * 3; if (k > .55 && t > beatAt) { sfx.beat(); beatAt = t + 950 - k * 520; } }
  if (act) { // wide open, snap, and the piece flies over to him
    const s = seats.get(act.id), e = t - act.at; if (!s || e > 2300 || !r) { if (!act.snap) settle(); act = null; } else {
      want = toward(s); open = e < 380 ? 1 : e < 470 ? .1 : e < 800 ? .55 : e < 2000 ? (Math.sin(e / 55) + 1) * .13 : 0; blink = e > 850 && e < 2000;
      if (e >= 400 && !act.snap) { settle(); act.snap = true; for (let i = 0; i < 26; i++) crumbs.push({ x: s.x + 2 + Math.random() * L.r * .8, y: s.y - 6 + Math.random() * 8, at: t + Math.random() * 160, stay: i % 5 === 0, col: [...Art.ICING[s.p.icing], "#e6b06a", "#c98a4a"][i % 5] }); }
    } }
  const off = Math.atan2(Math.sin(want - facing), Math.cos(want - facing)); facing += calm.matches ? off : off * Math.min(1, dt * 9);
  if (!r && !document.body.classList.contains("side")) { const m = $("mascot"), c = Art.rat(.5, open, facing, blink, 0); m.width = c.width; m.height = c.height; m.getContext("2d").drawImage(c, 0, 0); }
  g.drawImage(back.c, 0, 0);
  for (const a of W > 260 ? [-.62, 0, .62] : [-.45, .45]) Art.chair(g, L.x + Math.sin(a) * L.rx * 1.05, L.y - Math.cos(a) * L.ry * 1.02, L.R / 20);
  g.drawImage(wood.c, Math.round(L.x + wood.dx), Math.round(L.y + wood.dy));
  const room4it = (x, y) => [...seats.values()].every(s => Math.abs(s.x - x) > L.r * 3 || Math.abs(s.y - y) > L.r * 3.7);
  if (L.rx > 95) { const n = napkin(); if (room4it(L.x - L.rx * .4, L.y - L.ry * .2)) g.drawImage(n, Math.round(L.x - L.rx * .4 - n.width / 2), Math.round(L.y - L.ry * .2 - n.height / 2)); }
  if (!r && !document.body.classList.contains("side")) return; // the small menu has its own rat
  const z = L.z, ry = L.y - 6 * z, things = all.map(s => ({ y: s.y, draw: () => donut(s, turn, t, k) }));
  things.push({ y: L.y + 8, draw: () => { const c = Art.rat(z, open, facing, blink, Math.sin(t / 700) > 0 ? 1 : 0); g.globalAlpha = .28; g.fillStyle = "#2b130a"; g.beginPath(); g.ellipse(Math.round(rx), Math.round(ry + 33 * z), 24 * z, 9 * z, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.drawImage(c, Math.round(rx - c.width / 2), Math.round(ry - c.height * .54)); } });
  things.sort((a, b) => a.y - b.y).forEach(x => x.draw());
  const mx = rx + Math.sin(facing) * 16 * z, my = ry + (6 + Math.cos(facing) * 5) * z;
  crumbs = crumbs.filter(c => t < c.at + (c.stay ? 1200 : 420)); crumbs.forEach(c => { const q = Math.max(0, t - c.at) / 420; let x = c.x, y = c.y; if (c.stay) y += Math.min(1, q) * 6; else { x += (mx - x) * q; y += (my - y) * q - Math.sin(q * Math.PI) * 12; } g.fillStyle = c.col; g.fillRect(Math.round(x), Math.round(y), 2, 2); });
}
const settle = () => { if (room && act) { const p = who(act.id); if (p.id) shown.set(p.id, { bites: p.bites, most: p.most }); } };
let napkinArt; const napkin = () => { const s = Math.max(.6, L.R / 21); if (!napkinArt || napkinArt.s !== s) napkinArt = { s, c: Art.napkins(s) }; return napkinArt.c; };
function donut({ x, y, p }, turn, t, k) {
  const v = shown.get(p.id) || p, plateArt = plate(Math.round(L.r * 1.4)), R = Math.round(L.r * Math.min(1.3, 1 + (v.most - 2) * .09)), active = turn && turn.p === p;
  if (active) { g.globalAlpha = .5 + Math.sin(t / 160) * .2; g.fillStyle = `rgb(255, ${Math.round(213 - k * 165)}, ${Math.round(106 - k * 60)})`; g.beginPath(); /* gold to red as he opens, since his mouth is hidden from behind */ g.ellipse(Math.round(x), Math.round(y), L.r * 1.4 + 4, L.r * 1.1 + 4, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  g.globalAlpha = p.on === false && p.bites ? .5 : 1; g.drawImage(plateArt, Math.round(x - plateArt.width / 2), Math.round(y - plateArt.height / 2));
  if (v.bites > 0) { const c = Art.donut(p.icing, R, v.bites / v.most); g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2 - 2 - (active ? Math.abs(Math.sin(t / 260)) * 2 : 0))); } else { g.fillStyle = "#c98a4a"; [[-5, 1], [2, -2], [5, 3], [-1, 4], [-3, -3]].forEach(([a, b]) => g.fillRect(Math.round(x + a), Math.round(y + b), 1, 1)); }
  g.globalAlpha = 1;
}
setInterval(lobbyNote, 250);
addEventListener("resize", layout); if (visualViewport) { visualViewport.addEventListener("resize", layout); visualViewport.addEventListener("scroll", layout); }
$("donuts").append(...picks); pick(icing); layout(); update(null); requestAnimationFrame(frame);
{ const c = location.search.slice(1).toUpperCase(); if (c && c === store(session, "rumble-code")) { joining = { t: "join", code: c, key, icing, name: $("name").value }; connect(); } /* a refresh: back to your seat */ else if (/^[A-Z]{4}$/.test(c)) { $("code").value = c; note(`You're invited to table ${c}. Add your name and press Join.`); } }
lookUp(); document.fonts.ready.then(layout);
