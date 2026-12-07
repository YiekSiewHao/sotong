// Animated pixel-art scene for Sotong (all original art).
// TOP view: KL skyline, shophouses (kopitiam + mamak), candat sotong boat, your small sotong in the sea.
// DIVE view: after a correct answer, a dither wipe opens a deep-sea view and your sotong swims up
// in real squid-style pulses (contract -> jet -> coast), with the camera following.
window.Scene = (() => {
  const cv = document.getElementById("scene"), ctx = cv.getContext("2d");
  let W = 200, H = 300, HZ = 120, t = 0;
  let stars = [], glints = [], houses = [], towers = [];
  let catchA = null, parts = [], lineDepth = 0, lineTarget = 0;
  let prog = 0, progTarget = 0, progShown = false, sadT = 0;
  let mode = "top", cover = 0;                       // which view is drawn + dither wipe coverage
  let rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
  const R = Math.random;
  const px = (x, y, c, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, "0")).join(""); };

  // ---------- tiny 3x5 pixel font ----------
  const FONT = {
    A: ".1.1.11111.11.1", M: "1.11111111.11.1", K: "1.11.111.1.11.1", O: "1111.11.11.1111", P: "1111.11111..1..",
    I: "111.1..1..1.111", T: "111.1..1..1..1.", J: "..1..1..11.1111", D: "11.1.11.11.111.", G: "1111..1.11.1111",
    E: "1111..1111..111", H: "1.11.11111.11.1", "0": "1111.11.11.1111", "1": ".1.11..1..1.111", "2": "111..11111..111",
    "3": "111..1.11..1111", "4": "1.11.1111..1..1", "5": "1111..111..1111", "6": "1111..1111.1111", "7": "111..1..1..1..1",
    "8": "1111.11111.1111", "9": "1111.1111..1111", "!": ".1..1..1.....1.", " ": "...............",
  };
  function text(str, x, y, c, sc = 1) { [...str].forEach((ch, i) => { const g = FONT[ch] || FONT[" "];
    for (let j = 0; j < 15; j++) if (g[j] === "1") px(x + (i * 4 + j % 3) * sc, y + (j / 3 | 0) * sc, c, sc, sc); }); }
  const textW = (s, sc = 1) => (s.length * 4 - 1) * sc;

  // =====================================================================
  //  SQUID SPRITE: hand-drawn mantle poses + 1px arms, rendered at 8 fps
  // =====================================================================
  const MANTLE = {
    N: [ // relaxed
      "................",
      ".......kk.......",
      "......krrk......",
      ".....krprrk.....",
      ".....krpprk.....",
      "....krrpprrk....",
      "....krrprrrk....",
      "....krrprrrk....",
      "....krrrrrrk....",
      "....krrRrrrk....",
      "....krrrrrRk....",
      "....kRrrrrrk....",
      "....kwwrrwwk....",
      "....kwkrrwkk....",
      "....krrrrrrk....",
      "...kkrrRRrrkk...",
    ],
    C: [ // full of water: wider + shorter (anticipation)
      "................",
      "................",
      ".......kk.......",
      "......krrk......",
      ".....krpprk.....",
      "....krrpprrk....",
      "...krrrprrrrk...",
      "...krrrprrrrk...",
      "...krrRrrrrrk...",
      "...krrrrrrRrk...",
      "...kRrrrrrrrk...",
      "...kwwrrrrwwk...",
      "...kwkrrrrwkk...",
      "...krrrrrrrrk...",
      "...krrrrrrrrk...",
      "..kkrrRRRRrrkk..",
    ],
    J: [ // jetting: squeezed narrow + long, eyes looking up
      ".......kk.......",
      "......krrk......",
      "......krpk......",
      "......krpk......",
      ".....krpprk.....",
      ".....krprrk.....",
      ".....krprrk.....",
      ".....krrrrk.....",
      ".....krRrrk.....",
      ".....krrrRk.....",
      ".....kRrrrk.....",
      ".....krrrrk.....",
      ".....kkrrkk.....",
      ".....kwrrwk.....",
      ".....krrrrk.....",
      "....kkrRRrkk....",
    ],
  };
  // arm shapes per pose: len, long tentacle len, spread (fan out), curl (wave amount)
  const ARMS = {
    idle:     { len: 8,  long: 12, spread: .16, curl: 1.1 },
    contract: { len: 6,  long: 9,  spread: .62, curl: .35 },
    jet:      { len: 11, long: 15, spread: -.07, curl: 0 },
    glide:    { len: 10, long: 13, spread: .05, curl: .55 },
  };
  const POSE_MANTLE = { idle: "N", contract: "C", jet: "J", glide: "N" };
  const FINS = [ // [row, length] pairs for fin flap frames (up, mid, down)
    [[3, 1], [4, 2], [5, 3], [6, 2]],
    [[4, 1], [5, 2], [6, 3], [7, 2]],
    [[5, 1], [6, 2], [7, 3], [8, 1]],
  ];
  const SQ_W = 24, SQ_H = 34, OX = 4;
  const sqCache = {};
  function squidSprite(pose, phaseIdx, fin, gold, frown) {
    const key = [pose, phaseIdx, fin, gold ? 1 : 0, frown ? 1 : 0].join("|");
    if (sqCache[key]) return sqCache[key];
    const c = document.createElement("canvas"); c.width = SQ_W; c.height = SQ_H;
    const g = c.getContext("2d"), P = Sprites.PAL;
    const col = ch => gold ? ({ r: P.y, R: P.Y, p: P.l, k: "#5a3410" }[ch] || P[ch]) : P[ch];
    const dot = (x, y, ch) => { if (x < 0 || y < 0 || x >= SQ_W || y >= SQ_H) return; g.fillStyle = col(ch); g.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const M = MANTLE[POSE_MANTLE[pose]], A = ARMS[pose], ph = phaseIdx / 24 * Math.PI * 2;
    // arms + 2 long tentacles from the collar row
    const collar = M[15], a = collar.indexOf("k") + OX, b = collar.lastIndexOf("k") + OX, mid = (a + b) / 2;
    for (let i = 0; i < 10; i++) {
      const long = i >= 8, ax = long ? mid + (i === 8 ? -1.5 : 1.5) : lerp(a + 1, b - 1, i / 7), rel = ax - mid;
      const len = long ? A.long : A.len;
      let lastX = ax;
      for (let j = 1; j <= len; j++) {
        const x = ax + rel * A.spread * j * .35 + A.curl * Math.sin(ph + i * .9 + j * .55) * (j / len) * (long ? .7 : 1);
        const y = 15 + j;
        dot(x, y, long ? (j === len ? "p" : "R") : (j === len ? "p" : j % 3 === 0 ? "R" : "r"));
        if (Math.abs(x - lastX) > 1.2) dot((x + lastX) / 2, y - .5, "r");   // keep strands connected
        lastX = x;
      }
      if (long) { dot(lastX - 1, 16 + len, "r"); dot(lastX, 16 + len, "p"); dot(lastX, 17 + len, "R"); }  // tentacle club
    }
    // fins (not on the squeezed jet pose's widest point)
    FINS[fin].forEach(([row, len]) => { const r = M[row]; if (!r) return;
      const l = r.indexOf("k") + OX, rr = r.lastIndexOf("k") + OX; if (l < OX) return;
      for (let k = 1; k <= len; k++) { const ch = k === len ? "k" : "R"; dot(l - k, row, ch); dot(rr + k, row, ch); } });
    // mantle on top
    M.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ".") dot(x + OX, y, ch); }));
    if (frown) { const ey = 13; dot(OX + 7, ey + 1, "k"); dot(OX + 8, ey + 1, "k"); }
    return (sqCache[key] = c);
  }
  const silCache = {};
  function silhouette(src, color) {           // flat single-colour copy for motion smears
    const key = src.__k || (src.__k = Math.random().toString(36)); if (silCache[key + color]) return silCache[key + color];
    const c = document.createElement("canvas"); c.width = src.width; c.height = src.height; const g = c.getContext("2d");
    g.drawImage(src, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    return (silCache[key + color] = c);
  }
  function drawSquid(cx, y, S, pose, gold, alpha = 1, frown = false, smear = null) {
    const tt = isFinite(t) ? t : 0, phaseIdx = (Math.floor(tt * 8) % 24 + 24) % 24, finSeq = [0, 1, 2, 1];
    const fin = pose === "jet" ? 1 : finSeq[(Math.floor(tt * (pose === "idle" ? 5 : 10)) % 4 + 4) % 4];
    let c = squidSprite(pose, phaseIdx, fin, gold, frown);
    if (smear) c = silhouette(c, smear);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = alpha;
    ctx.drawImage(c, Math.round(cx - (OX + 8) * S), Math.round(y), SQ_W * S, SQ_H * S);
    ctx.restore();
  }

  // =====================================================================
  //  LAYOUT
  // =====================================================================
  // dive world: 1 m = PPM internal pixels, 0 m = surface, seabed at 73 m
  let PPM = 30, SEABED = 0, dBands = [], snow = [], weeds = [], corals = [], rocks = [], jellies = [], schools = [], glow = [], rays = [], bubbles = [];
  function resize() {
    // integer pixel scale for crisp, undistorted pixel art on every screen size/orientation
    const vw = Math.max(1, innerWidth), vh = Math.max(1, innerHeight);
    const sc = Math.max(1, Math.floor(Math.min(vw / 190, vh / 250)));
    W = Math.ceil(vw / sc); H = Math.ceil(vh / sc);
    cv.width = W; cv.height = H; cv.style.width = W * sc + "px"; cv.style.height = H * sc + "px";
    HZ = Math.round(H * (H < 240 ? .46 : .40));
    rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
    stars = Array.from({ length: Math.round(W * HZ / 300) }, () => ({ x: rand() * W | 0, y: rand() * HZ * .55 | 0, p: rand() * 6.28, b: rand() < .15 }));
    const cols = ["#e8a3a8", "#9fd3c7", "#f3d27a", "#a9c4ea", "#f0b98a", "#c9b3e6", "#bfe3a0", "#f5e6c8"];
    houses = []; let x = -5;
    while (x < W) { const w = 22 + (rand() * 3 | 0) * 3; houses.push({ x, w, h: 30 + (rand() * 3 | 0) * 3, c: cols[rand() * cols.length | 0],
      sign: rand() < .55 ? "#b8322a" : "#2f6b4f", lit: [0, 1, 2, 3].map(() => rand() < .6) }); x += w; }
    towers = []; for (let bx = 0; bx < W; bx += 6 + (rand() * 8 | 0)) towers.push({ x: bx, w: 5 + (rand() * 7 | 0), h: 8 + (rand() * 22 | 0), win: rand() });
    glints = Array.from({ length: Math.round(W * (H - HZ) / 300) }, () => ({ x: rand() * W, y: HZ + 2 + Math.pow(rand(), 1.8) * (H - HZ), l: 2 + rand() * 5 | 0 }));

    PPM = Math.max(22, Math.round(H / 14));
    SEABED = 73 * PPM;
    const stops = [[0, "#24457f"], [10, "#1d3a6e"], [25, "#15295a"], [40, "#0f2049"], [55, "#0a1838"], [73, "#060f26"]];
    dBands = [];
    for (let d = 0; d < 73; d += 2) { let i = 0; while (stops[i + 1][0] < d) i++;
      const [d0, c0] = stops[i], [d1, c1] = stops[i + 1]; dBands.push({ y0: d * PPM, y1: (d + 2) * PPM, c: mix(c0, c1, (d - d0) / (d1 - d0)) }); }
    snow = Array.from({ length: Math.round(W * H / 260) }, () => ({ x: rand() * W, y: rand() * H * 3, s: rand() < .15 ? 2 : 1, c: rand() < .5 ? "#2c4b80" : "#3d5f96" }));
    rays = Array.from({ length: 5 }, (_, i) => ({ x: W * (.08 + i * .21) + rand() * 10, w: 5 + rand() * 7 | 0, p: rand() * 6 }));
    weeds = Array.from({ length: Math.round(W / 12) }, () => ({ x: rand() * W | 0, h: 20 + rand() * 40 | 0, p: rand() * 6, c: rand() < .5 ? "#2f8a4f" : "#4fae6a" }));
    corals = Array.from({ length: Math.round(W / 40) + 2 }, () => ({ x: rand() * W | 0, h: 10 + rand() * 14 | 0, c: ["#f59a8a", "#ee7a32", "#b07ae0", "#f7c548"][rand() * 4 | 0], dir: rand() < .5 ? 1 : -1 }));
    rocks = Array.from({ length: Math.round(W / 30) }, () => ({ x: rand() * W | 0, w: 8 + rand() * 14 | 0, h: 4 + rand() * 6 | 0 }));
    jellies = [18, 31, 46, 58].map(d => ({ d, x: rand() * W, p: rand() * 6, c: rand() < .5 ? "#f2a7e0" : "#a7d8f2" }));
    schools = [{ d: 7, n: 9, dir: 1, sp: 12, x0: rand() * W }, { d: 23, n: 12, dir: -1, sp: 9, x0: rand() * W }, { d: 39, n: 8, dir: 1, sp: 7, x0: rand() * W }];
    glow = Array.from({ length: Math.round(W / 2) }, () => ({ x: rand() * W, y: (45 + rand() * 26) * PPM, p: rand() * 6 }));
  }

  // =====================================================================
  //  TOP VIEW
  // =====================================================================
  function sky() {
    const sb = ["#120a28", "#1a1038", "#24164a", "#30205c", "#3d2a6a"], bh = HZ / sb.length;
    sb.forEach((c, i) => { px(0, i * bh, c, W, bh + 1);
      if (i) for (let x = 0; x < W; x += 2) for (let y = 0; y < 2; y++) px(x + (y % 2), Math.round(i * bh) - 2 + y, sb[i - 1]); });
    stars.forEach(s => { if (Math.sin(t * 2 + s.p) > -.6) px(s.x, s.y, s.b ? "#fff4e0" : "#9d8fd0"); });
    const mx = Math.round(W * .86), my = Math.round(HZ * .16), r = 9;
    for (let y = -r - 3; y <= r + 3; y++) for (let x = -r - 3; x <= r + 3; x++) { const d = Math.hypot(x, y);
      if (d <= r) px(mx + x, my + y, (x + y > 5 && d > r - 3) ? "#e8d590" : "#fff1c1"); else if (d <= r + 3 && (x + y) % 2 === 0) px(mx + x, my + y, "#4a3a7a"); }
    [[-3, -2, 2], [2, 2, 3]].forEach(([x, y, s]) => px(mx + x, my + y, "#e8d590", s, s));
  }

  function skyline() {
    const base = HZ - 4, dark = "#22183f";
    towers.forEach(b => { px(b.x, base - b.h, dark, b.w, b.h);
      for (let y = base - b.h + 2; y < base - 2; y += 3) for (let x = b.x + 1; x < b.x + b.w - 1; x += 2) if (((x * 7 + y * 13) % 10) / 10 < b.win * .5) px(x, y, "#c9a85a"); });
    const kx = Math.round(W * .14), kh = Math.round(HZ * .62);            // KL Tower
    px(kx, base - kh, "#2b2050", 3, kh); px(kx - 4, base - kh * .8, "#2b2050", 11, 5); px(kx - 3, base - kh * .8 - 2, "#2b2050", 9, 2);
    px(kx + 1, base - kh - 10, "#2b2050", 1, 10); px(kx - 3, base - kh * .8 + 1, Math.sin(t * 2) > 0 ? "#8fdcf0" : "#5d8fd6", 9, 1);
    if (Math.sin(t * 3) > 0) px(kx + 1, base - kh - 11, "#e04a3a");
    const mx = Math.round(W * .36), mh = Math.round(HZ * .78);            // Merdeka 118
    for (let y = 0; y < mh; y++) { const w = y > mh * .85 ? Math.max(1, Math.round(10 * (mh - y) / (mh * .15))) : 10; px(mx + 5 - w / 2, base - y, "#2b2050", w, 1);
      if (y % 4 === 0 && y < mh * .85) px(mx + 3 + (y % 8 ? 0 : 3), base - y, "#5d6fb0", 1, 1); }
    px(mx + 4, base - mh - 14, "#5d6fb0", 1, 14);
    const p0 = Math.round(W * .58), ph = Math.round(HZ * .68);            // Petronas Twin Towers
    [0, 13].forEach(o => { const tx = p0 + o;
      for (let y = 0; y < ph; y++) { const step = y > ph * .9 ? 3 : y > ph * .8 ? 2 : y > ph * .65 ? 1 : 0, w = 7 - step * 2;
        px(tx + step, base - y, y % 3 ? "#8a98d0" : "#c9d3ff", w, 1); px(tx + step, base - y, "#5b6aa8", 1, 1); }
      px(tx + 3, base - ph - 10, "#c9d3ff", 1, 10); });
    px(p0 + 7, base - Math.round(ph * .45), "#c9d3ff", 6, 2); px(p0 + 8, base - Math.round(ph * .45) + 2, "#8a98d0", 1, 3); px(p0 + 11, base - Math.round(ph * .45) + 2, "#8a98d0", 1, 3);
  }

  function town() {
    const g = HZ - 3;
    px(0, g, "#4a3b55", W, 3); px(0, g, "#6a5a70", W, 1);
    houses.forEach((h, i) => {
      const top = g - h.h;
      px(h.x, top, h.c, h.w, h.h);
      px(h.x - 1, top - 2, "#9c4a33", h.w + 2, 2); px(h.x - 1, top - 3, "#c4683f", h.w + 2, 1);
      const n = h.w > 26 ? 3 : 2, gap = Math.floor((h.w - n * 5) / (n + 1));
      for (let k = 0; k < n; k++) { const wx = h.x + gap + k * (5 + gap), wy = top + 4;
        px(wx, wy, "#2f6b4f", 5, 7); px(wx + 1, wy + 1, h.lit[k] ? (Math.sin(t * .5 + i + k) > -.95 ? "#ffd27a" : "#e0a84a") : "#3a2a4a", 3, 5); }
      px(h.x + 1, top + 13, h.sign, h.w - 2, 5); px(h.x + 1, top + 13, "#1b1030", h.w - 2, 1);
      for (let cx = h.x + 4; cx < h.x + h.w - 4; cx += 4) px(cx, top + 15, "#f7c548", 2, 2);
      px(h.x + 1, top + 19, "#2a1d3a", h.w - 2, h.h - 19);
      for (let cx = h.x + 1; cx < h.x + h.w; cx += 8) px(cx, top + 19, h.c, 2, h.h - 19);
      if (h.lit[3]) px(h.x + 4, top + 22, "#7a4a2a", h.w - 8, h.h - 23);
      if (i % 2 === 0) [h.x + 3, h.x + h.w - 7].forEach((lx, j) => Sprites.draw(ctx, "lantern", lx + Math.round(Math.sin(t * 1.5 + i + j) * .6), top + 18));
    });
    const kx = Math.round(W * .04), ky = g - 34;                           // KOPITIAM
    px(kx - 2, ky - 2, "#1b1030", textW("KOPITIAM") + 4, 9); px(kx - 1, ky - 1, "#b8322a", textW("KOPITIAM") + 2, 7); text("KOPITIAM", kx, ky, "#f7c548");
    const tx = kx + 4;
    px(tx + 10, g - 7, "#e8e4dc", 10, 2); px(tx + 14, g - 5, "#1b1030", 2, 5);
    Sprites.draw(ctx, "uncle", tx, g - 14); Sprites.draw(ctx, "aunty", tx + 20, g - 14, 1, true);
    if (Math.sin(t * 1.3) > .6) px(tx + 9, g - 19 - ((t * 6) % 3), "#d3dae6");
    const mx = Math.round(W * .62), aw = 40;                                // MAMAK stall
    for (let x = 0; x < aw; x++) px(mx + x, g - 22, (x >> 2) % 2 ? "#3ea35f" : "#fff4e0", 1, 4);
    for (let x = 0; x < aw; x += 4) px(mx + x + 1, g - 18, (x >> 2) % 2 ? "#3ea35f" : "#fff4e0", 2, 1);
    px(mx + 1, g - 31, "#1b1030", textW("MAMAK 24J") + 4, 8);
    text("MAMAK 24J", mx + 3, g - 30, Math.sin(t * 7) > -.7 ? "#7dff9a" : "#2f6b4f");
    const ttx = mx + 4, tty = g - 17, pull = 4 + Math.round((Math.sin(t * 2.2) + 1) * 3);
    Sprites.draw(ctx, "tehtarik", ttx, tty - 2);
    px(ttx + 8, tty - 6 - pull, "#8a5a34", 1, pull + 3); px(ttx + 8, tty - 8 - pull, "#fff4e0", 3, 3); px(ttx + 9, tty + 5, "#fff4e0", 3, 3);
    for (let y = tty - 5 - pull; y < tty + 5; y++) if ((y + (t * 20 | 0)) % 3) px(ttx + 10, y, "#c58b4e");
    [[mx + 18, "#d64545"], [mx + 30, "#3f78d6"]].forEach(([x, c]) => { px(x, g - 6, c, 8, 2); px(x + 1, g - 4, c, 1, 4); px(x + 6, g - 4, c, 1, 4);
      px(x - 3, g - 3, c, 3, 1); px(x - 3, g - 2, c, 1, 2); px(x - 1, g - 2, c, 1, 2); px(x + 2, g - 9, "#fff4e0", 2, 3); });
    Sprites.draw(ctx, "car", W - 30, g - 10);
    for (let x = 2; x < W; x += 6) px(x, g - 1, ["#f7c548", "#e04a3a", "#7dff9a", "#8fdcf0"][(x / 6 + (t * 2 | 0)) % 4 | 0]);
  }

  function seaTop() {
    const sb = ["#1f3a72", "#1a3264", "#152a56", "#112249", "#0c1a3a"], bh = (H - HZ) / sb.length;
    sb.forEach((c, i) => { px(0, HZ + i * bh, c, W, bh + 1); if (i) for (let x = 0; x < W; x += 2) px(x, Math.round(HZ + i * bh), sb[i - 1]); });
    px(0, HZ, "#3a5a9a", W, 1);
    const mx = Math.round(W * .86);
    for (let y = HZ + 2; y < HZ + 40; y += 2) { const w = 2 + ((y * 7 + (t * 6 | 0)) % 7); if ((y + (t * 4 | 0)) % 4) px(mx - w / 2, y, "#e8d590", w, 1); }
    houses.forEach((h, i) => { if (h.lit[0] && i % 2) for (let y = HZ + 2; y < HZ + 14; y += 3) px(h.x + h.w / 2 + Math.sin(t * 2 + y) * 2, y, "#c9a85a", 2, 1); });
    glints.forEach(w => { const x = ((w.x + t * (4 + (w.y - HZ) * .05)) % (W + 10)) - 5; px(x, w.y, "#5d8fd6", w.l, 1); });
  }

  function boat() {
    const bw = Sprites.size("boat").w, bx = Math.round(W * .1), bob = Math.round(Math.sin(t * 1.6) * 1.2);
    const by = HZ + Math.round((H - HZ) * .07) + bob, gx = bx + bw - 6, gy = by + 8;
    for (let r = 30; r > 0; r -= 7) for (let y = -r / 3; y < r / 3; y++) for (let x = -r; x < r; x++)
      if ((x + y + (r / 7 | 0)) % 2 === 0 && (x * x) / (r * r) + (y * y * 9) / (r * r) < 1) px(gx + x, gy + 6 + y, r > 16 ? "#2c4a80" : "#4a6a9a");
    px(bx + bw - 7, by - 14, "#5a3820", 1, 14); px(bx + bw - 9, by - 14, "#5a3820", 4, 1);
    const fl = Math.sin(t * 9) > 0;
    px(bx + bw - 10, by - 13, "#1b1030", 3, 1); px(bx + bw - 10, by - 12, fl ? "#fff1a8" : "#f7c548", 3, 3); px(bx + bw - 10, by - 9, "#1b1030", 3, 1);
    for (let i = 0; i < 12; i += 2) { const a = i / 12 * 6.28, rr = 5 + (fl ? 1 : 0); px(bx + bw - 9 + Math.cos(a) * rr, by - 11 + Math.sin(a) * rr, "#c4841f"); }
    Sprites.draw(ctx, "pakcik", bx + 12, by - 10);
    Sprites.draw(ctx, "boat", bx, by);
    const rx = bx + 21, ry = by - 6, tipX = bx + bw + 12, tipY = by - 16;
    for (let i = 0; i <= 20; i++) px(rx + (tipX - rx) * i / 20, ry + (tipY - ry) * i / 20 - Math.sin(i / 20 * 3.14) * 2, "#8a5a34");
    lineDepth += (lineTarget - lineDepth) * .06;
    const endY = by + 6 + lineDepth;
    for (let y = tipY; y < endY; y++) if (y <= by + 6 || y % 2 === 0) px(tipX + (y > by + 6 ? Math.sin(y * .2 + t) : 0), y, y > by + 6 ? "#8fdcf0" : "#d3dae6");
    if (lineDepth > 3) { px(tipX - 1, endY, "#ff8ad8", 3, 2); if (Math.sin(t * 6) > 0) px(tipX, endY + 2, "#fff4e0"); }
    return { tipX, tipY, by, gx, bx, bw };
  }

  function drawCatch(b) {
    if (!catchA) return;
    const a = catchA, el = (performance.now() - a.t0) / 1000;
    if (!a.key) { if (el < 1.5) for (let i = 0; i < 3; i++) px(b.tipX + Math.sin(el * 5 + i) * 2, b.by + 8 + lineDepth - el * 20 - i * 6, "#8fdcf0", 2, 2); return; }
    const sz = Sprites.size(a.key), sc = 2, k = Math.min(1, el / .9), e = easeOut(k);
    const x = b.tipX - sz.w * sc / 2, y = lerp(b.by + 30, b.tipY + 4, e) + Math.sin(el * 3) * (k === 1 ? 2 : 0);
    if (el > .4 && !a.splashed) { a.splashed = true; if (window.Sfx) Sfx.splash(); for (let i = 0; i < 18; i++) parts.push({ x: b.tipX, y: b.by + 8, vx: (R() - .5) * 60, vy: -40 - R() * 50, c: R() < .5 ? "#8fdcf0" : "#fff4e0", life: 1, g: 1 }); }
    if (a.key === "emas" && k === 1 && R() < .5) parts.push({ x: x + R() * sz.w * sc, y: y + R() * sz.h * sc, vx: 0, vy: -10, c: R() < .5 ? "#fff1a8" : "#f7c548", life: .8, g: 0 });
    Sprites.draw(ctx, a.key, x, y, sc);
  }

  // your sotong in the TOP view: small, idle, at a compressed depth
  function topSquid(b, dt) {
    if (!progShown) return;
    prog += (progTarget - prog) * Math.min(1, dt * 3);
    sadT = Math.max(0, sadT - dt);
    const top = b.by + 18, bottom = Math.min(H - 40, HZ + (H - HZ) * .44), y = lerp(bottom, top, prog);
    const cx = b.gx + 22, sink = sadT > 0 ? Math.round(Math.sin((1 - sadT / 1.4) * Math.PI) * 4) : 0;
    const bob = Math.round(Math.sin(t * 2.2) * 1);
    drawSquid(cx, Math.round(y) + sink + bob, 1, "idle", prog > .97, 1, sadT > 0);
    if (sadT > 0 && R() < .05) parts.push({ x: cx, y: y + sink, vx: 0, vy: -14, c: "#8fdcf0", life: 1.2, g: -.05 });
    const depth = Math.max(0, Math.round((1 - prog) * 70)), label = progTarget >= .999 && prog > .97 ? "DAPAT!" : depth + "M";
    const lx = cx + 10, ly = Math.round(y) + 4; px(lx - 2, ly - 2, "#0c1a3a", textW(label) + 4, 9); text(label, lx, ly, prog > .95 ? "#f7c548" : "#8fdcf0");
    const gx = W - 6; px(gx, top, "#1b2e5a", 2, bottom - top);
    for (let k = 0; k <= 7; k++) px(gx - 1, top + (bottom - top) * k / 7, "#3a5a9a", 4, 1);
    px(gx - 2, y + 6, "#f7c548", 6, 2);
  }

  // =====================================================================
  //  DIVE VIEW
  // =====================================================================
  const dv = { active: false, steps: [], i: 0, st: 0, depth: 0, cam: 0, camV: 0, gold: false, done: null, ghosts: [] };
  const S = 3;                                     // squid pixel scale in the dive view
  const SQ_SCREEN = () => Math.round(H * .30);     // where the squid's head sits on screen

  function buildSwim(from, to, gold) {
    const d0 = (1 - from) * 70, d1 = (1 - to) * 70, dist = d0 - d1;
    const pulses = clamp(Math.ceil(dist / 5), 1, 3), steps = [];
    steps.push({ k: "cover", d: .26 }, { k: "open", d: .26 }, { k: "hold", d: .25 });
    for (let p = 0; p < pulses; p++) {
      const a = d0 - dist * p / pulses, b = d0 - dist * (p + 1) / pulses;
      steps.push({ k: "contract", d: .14, a, b }, { k: "jet", d: .18, a, b }, { k: "glide", d: .42, a, b });
    }
    steps.push({ k: "end", d: to >= .999 ? 1.1 : .6 }, { k: "close", d: .26 }, { k: "reveal", d: .26 });
    Object.assign(dv, { active: true, steps, i: 0, st: 0, depth: d0, from, to, gold, ghosts: [] });
    dv.cam = dv.depth * PPM - SQ_SCREEN(); dv.camV = 0;
  }

  function stepSwim(dt) {
    if (!dv.active) return;
    dv.st += dt;
    let s = dv.steps[dv.i];
    while (s && dv.st >= s.d) { dv.st -= s.d; onStepEnd(s); dv.i++; s = dv.steps[dv.i]; if (s) onStepStart(s); }
    if (!s) { dv.active = false; mode = "top"; cover = 0; const f = dv.done; dv.done = null; f && f(); return; }
    const k = clamp(dv.st / s.d, 0, 1);
    if (s.k === "cover") { mode = "top"; cover = k; }
    else if (s.k === "open") { mode = "dive"; cover = 1 - k; }
    else if (s.k === "close") { mode = "dive"; cover = k; }
    else if (s.k === "reveal") { mode = "top"; cover = 1 - k; }
    else cover = 0;
    // squid depth per pulse phase: anticipation dip -> fast jet -> coast
    if (s.k === "contract") dv.depth = s.a + .12 * Math.sin(k * Math.PI / 2);
    if (s.k === "jet") dv.depth = lerp(s.a + .12, lerp(s.a, s.b, .78), easeOut(k));
    if (s.k === "glide") dv.depth = lerp(lerp(s.a, s.b, .78), s.b, easeOut(k));
    prog = 1 - dv.depth / 70;
    // camera: critically-damped spring toward keeping the squid at a fixed screen height
    const target = dv.depth * PPM - SQ_SCREEN(), w = 9;
    dv.camV += (w * w * (target - dv.cam) - 2 * w * dv.camV) * dt; dv.cam += dv.camV * dt;
  }
  function onStepStart(s) {
    if (s.k === "jet" && window.Sfx) Sfx.jet();
    if (s.k === "jet") for (let i = 0; i < 5; i++) bubbles.push({ x: W / 2 + (R() - .5) * 8, y: dv.depth * PPM + 15 * S + R() * 6, vy: -10 - R() * 14, vx: (R() - .5) * 14, life: 1.4 + R() * .6, big: i < 2 });
  }
  function onStepEnd(s) {
    if (s.k === "glide" && s === dv.steps.filter(x => x.k === "glide").slice(-1)[0] && (dv.gold || dv.to >= .999))
      for (let i = 0; i < 16; i++) parts.push({ x: W / 2 + (R() - .5) * 40, y: dv.depth * PPM + R() * 50, vx: (R() - .5) * 10, vy: -12 - R() * 10, c: R() < .5 ? "#fff1a8" : "#f7c548", life: 1, g: 0, world: true });
    if (s.k === "close") { progTarget = dv.to; prog = dv.to; }
  }
  const curStep = () => dv.active ? dv.steps[dv.i] : null;

  function diveView(dt) {
    const cam = Math.round(dv.cam), v0 = cam, v1 = cam + H;
    const Y = wy => wy - cam, vis = (wy, m = 30) => wy > v0 - m && wy < v1 + m;
    // water
    px(0, 0, "#060f26", W, H);
    dBands.forEach((b, i) => { if (b.y1 < v0 || b.y0 > v1) return; px(0, Y(b.y0), b.c, W, b.y1 - b.y0 + 1);
      if (i) { const pc = dBands[i - 1].c; for (let x = (b.y0 / PPM) % 2; x < W; x += 2) px(x, Y(b.y0), pc); } });
    // surface seen from below (only near 0 m)
    if (v0 < 0) {
      px(0, Y(-H), "#2f5aa0", W, H);
      for (let x = 0; x < W; x++) { const wv = Math.round(Math.sin(x * .12 + t * 2) * 1.5 + Math.sin(x * .05 - t) * 1.5); px(x, Y(wv - 1), "#8fdcf0", 1, 1); px(x, Y(wv - 3), "#5d8fd6", 1, 2); }
      const hx = Math.round(W * .3); px(hx, Y(-6), "#0b1430", 46, 5); px(hx + 3, Y(-1), "#0b1430", 40, 2); px(hx + 8, Y(1), "#0b1430", 30, 1);
      const lx = hx + 40; for (let r = 14; r > 0; r -= 4) for (let a = 0; a < 20; a++) { const an = a / 20 * 6.28; if ((a + r) % 2) px(lx + Math.cos(an) * r, Y(-2) + Math.sin(an) * r * .5, r > 8 ? "#4a74b8" : "#fff1a8"); }
    }
    // god rays near the surface
    rays.forEach(r => { const len = 24 * PPM; for (let wy = 0; wy < len; wy += 2) { if (!vis(wy, 0)) continue; const k = wy / len;
      if ((wy >> 1) % (k < .5 ? 2 : 3)) continue;
      px(r.x + wy * .25 + Math.sin(t * .4 + r.p) * 4, Y(wy), k < .4 ? "#2c5292" : "#20407a", Math.max(1, Math.round(r.w * (1 - k))), 1); } });
    // marine snow (parallax 0.6, gentle drift; no streaks)
    snow.forEach(p => { const sy = (((p.y + t * 3 - cam * .6) % (H + 4)) + H + 4) % (H + 4) - 2; px(p.x + Math.sin(t * .5 + p.y) * 1, sy, p.c, p.s, p.s); });
    // bioluminescence
    glow.forEach(g => { if (!vis(g.y)) return; const b = Math.sin(t * 2 + g.p); if (b > .3) px(g.x + Math.sin(t * .3 + g.p) * 3, Y(g.y), b > .8 ? "#9ff7e8" : "#3fbfa8"); });
    // depth markers every 5 m
    for (let d = 5; d <= 70; d += 5) { const wy = d * PPM; if (!vis(wy)) continue;
      for (let x = 0; x < W; x += 8) px(x, Y(wy), d % 10 ? "#14284f" : "#1d3a6c", 4, 1);
      const lab = d + "M"; px(W - textW(lab) - 7, Y(wy) - 4, "#0a1736", textW(lab) + 4, 9); text(lab, W - textW(lab) - 5, Y(wy) - 2, d % 10 ? "#33548a" : "#5d8fd6"); }
    // fish schools
    schools.forEach(s => { const y0 = s.d * PPM; if (!vis(y0, 40)) return;
      for (let k = 0; k < s.n; k++) { const span = W + 120, x = (((s.x0 + t * s.sp * s.dir + (k % 4) * 11 * s.dir) % span) + span) % span - 60;
        Sprites.draw(ctx, "bilis", x, Y(y0 + (k >> 2) * 7 + (k % 2) * 3) + Math.round(Math.sin(t * 3 + k)), 1, s.dir > 0); } });
    // penyu
    const ty = 14 * PPM + Math.sin(t * .6) * 6;
    if (vis(ty)) { const span = W + 60, tx = ((t * 7) % span) - 30; Sprites.draw(ctx, Math.floor(t * 3) % 2 ? "penyu" : "penyu2", tx, Y(ty)); }
    // jellyfish
    jellies.forEach(j => { const wy = j.d * PPM + Math.sin(t * .5 + j.p) * 10; if (!vis(wy)) return;
      const x = Math.round((j.x + Math.sin(t * .2 + j.p) * 18 + W) % W), y = Y(wy), pulse = Math.floor(t * 4 + j.p) % 4 < 2 ? 1 : 0, w = 5 + pulse;
      px(x - w + 2, y, "#fff0fb", w * 2 - 4, 1); px(x - w + 1, y + 1, j.c, w * 2 - 2, 1); px(x - w, y + 2, j.c, w * 2, 2); px(x - w, y + 4, "#fff0fb", w * 2, 1);
      for (let k = 0; k < 4; k++) for (let s = 0; s < 10; s += 2) px(x - w + 1 + k * (w * 2 - 2) / 3 + Math.round(Math.sin(t * 3 + s * .5 + k)), y + 6 + s - pulse, j.c); });
    // seabed
    if (vis(SEABED, 80)) {
      const fy = Y(SEABED);
      px(0, fy, "#2b3656", W, 4); px(0, fy + 4, "#202a47", W, H);
      for (let x = 0; x < W; x += 3) if ((x * 7) % 11 < 3) px(x, fy + 1 + (x % 3), "#3b4a72");
      rocks.forEach(r => { px(r.x, fy - r.h, "#151d36", r.w, r.h); px(r.x + 1, fy - r.h, "#243055", r.w - 3, 1); });
      weeds.forEach(w => { for (let j = 0; j < w.h; j += 2) { const x = w.x + Math.round(Math.sin(t * 1.3 + w.p + j * .18) * j * .12); px(x, fy - j, w.c, 2, 2); if (j % 8 === 4) px(x + (j % 16 ? 2 : -2), fy - j, "#6fcf87"); } });
      corals.forEach(c => { const br = (x, y, len, dir, depth) => { for (let i = 0; i < len; i++) px(x + dir * i * .5, y - i, c.c);
          if (depth > 0) { br(x + dir * len * .5, y - len, len * .6, -1, depth - 1); br(x + dir * len * .5, y - len, len * .6, 1, depth - 1); } else px(x + dir * len * .5 - 1, y - len - 1, "#fff4e0", 2, 2); };
        br(c.x, fy, c.h * .6, c.dir, 2); });
      const sx = W * .7 | 0; px(sx - 3, fy - 2, "#ee7a32", 7, 1); px(sx, fy - 5, "#ee7a32", 1, 7); px(sx, fy - 2, "#f7c548");
      Sprites.draw(ctx, "ketam", W * .25 + Math.round(Math.sin(t * .35) * 25), fy - 13);
    }
    // bubbles (world space; left behind as the squid jets)
    bubbles = bubbles.filter(p => (p.life -= dt) > 0);
    bubbles.forEach(p => { p.vy -= 4 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.vx *= .96;
      const bx = Math.round(p.x + Math.sin(p.y * .25) * 1), by = Y(p.y);
      if (p.big) { px(bx - 1, by, "#8fdcf0", 1, 2); px(bx + 2, by, "#8fdcf0", 1, 2); px(bx, by - 1, "#8fdcf0", 2, 1); px(bx, by + 2, "#8fdcf0", 2, 1); px(bx, by, "#fff4e0"); }
      else px(bx, by, "#8fdcf0", 2, 2); });
    // the squid (+ smear ghosts during the jet)
    const s = curStep(), k = s ? clamp(dv.st / s.d, 0, 1) : 1;
    const pose = !s ? "idle" : s.k === "contract" ? "contract" : s.k === "jet" ? "jet" : s.k === "glide" ? (k < .55 ? "glide" : "idle") : "idle";
    const gold = dv.gold || (dv.to >= .999 && (s && (s.k === "end" || s.k === "close")));
    const sy = Y(Math.round(dv.depth * PPM)), cx = Math.round(W / 2);
    if (s && s.k === "jet" && k < .5) drawSquid(cx, sy + 5 * S, S, "jet", gold, .4 * (1 - k * 2), false, gold ? "#c4841f" : "#7a2a3a");
    const idleBob = pose === "idle" ? Math.round(Math.sin(t * 2.4) * 1.5) : 0;
    drawSquid(cx, sy + idleBob, S, pose, gold);
    parts.filter(p => p.world).forEach(p => px(p.x, Y(p.y), p.c, 2, 2));
    // HUD
    const depth = Math.max(0, Math.round(dv.depth)), done = dv.to >= .999 && s && (s.k === "end" || s.k === "close");
    const big = done ? "DAPAT!" : depth + "M", w = Math.max(textW(big, 3), textW("DEPTH")) + 10;
    px(4, 4, "#0a1736", w, 31); px(4, 4, "#3a5a9a", w, 1); px(4, 34, "#3a5a9a", w, 1);
    text("DEPTH", 9, 8, "#5d8fd6"); text(big, 9, 16, done || dv.gold ? "#f7c548" : "#fff4e0", 3);
    if (s && (s.k === "jet" || s.k === "glide")) { const on = Math.floor(t * 10) % 2; px(w + 8, 14, on ? "#7dff9a" : "#3ea35f", 1, 1); px(w + 7, 15, on ? "#7dff9a" : "#3ea35f", 3, 1); px(w + 6, 16, on ? "#7dff9a" : "#3ea35f", 5, 1); }
  }

  // dither wipe (4x4 Bayer)
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function wipe(c) { if (c <= 0) return; const cs = 5;
    for (let y = 0; y < H; y += cs) for (let x = 0; x < W; x += cs) if (BAYER[((y / cs) % 4) * 4 + (x / cs) % 4] / 16 < c) px(x, y, "#060f26", cs, cs); }

  function particles(dt) {
    parts = parts.filter(p => (p.life -= dt) > 0);
    parts.forEach(p => { p.vy += 140 * dt * (p.g ?? 1); p.x += p.vx * dt; p.y += p.vy * dt; if (!p.world && mode === "top") px(p.x, p.y, p.c, 2, 2); });
  }

  // =====================================================================
  //  LOOP
  // =====================================================================
  let last = performance.now();
  function frame(now) {
    if (!isFinite(now)) now = performance.now();
    const dt = clamp((now - last) / 1000, 0, .05) || 0; last = now; t += dt; if (!isFinite(t)) t = 0;
    stepSwim(dt);
    if (mode === "dive") diveView(dt);
    else { sky(); skyline(); town(); seaTop(); const b = boat(); topSquid(b, dt); drawCatch(b); }
    particles(dt);
    wipe(cover);
    requestAnimationFrame(frame);
  }
  let rzT = null; const onResize = () => { clearTimeout(rzT); rzT = setTimeout(resize, 120); };
  addEventListener("resize", onResize); addEventListener("orientationchange", onResize);
  resize(); requestAnimationFrame(frame);

  return {
    cast() { catchA = null; lineTarget = Math.round((H - HZ) * .3); },
    reel(key) { lineTarget = 0; catchA = { key, t0: performance.now() }; },
    idle() { catchA = null; lineTarget = Math.round((H - HZ) * .12); },
    progress(p, instant) { progShown = true; progTarget = clamp(p, 0, 1); if (instant) prog = progTarget; },
    // play the dive cinematic from -> to (0..1); resolves when it has wiped back to the top view
    playSwim(from, to, gold) { progShown = true; return new Promise(res => { buildSwim(clamp(from, 0, 1), clamp(to, 0, 1), gold); dv.done = res; }); },
    swimming: () => dv.active,
    skipSwim() { if (!dv.active) return; const idx = dv.steps.findIndex(s => s.k === "close");
      dv.depth = (1 - dv.to) * 70; dv.cam = dv.depth * PPM - SQ_SCREEN(); dv.camV = 0; prog = dv.to;
      if (dv.i < idx) { dv.i = idx; dv.st = 0; } },
    sad() { progShown = true; sadT = 1.4; },
  };
})();
