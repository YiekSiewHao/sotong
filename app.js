(() => {
  let PER_DAY = 7; const SECONDS = 25, EPOCH = Date.UTC(2026, 0, 1);
  // Six catch tiers: lower pct (fewer players gave it) = better catch.
  const TIERS = [
    { min: 25,  key: "bilis",   name: "Ikan Bilis",   pts: 10,  emo: "🐟", say: "Semua orang jawab ni…" },
    { min: 12,  key: "kembung", name: "Ikan Kembung", pts: 25,  emo: "🐠", say: "Biasa-biasa je" },
    { min: 6,   key: "ketam",   name: "Ketam",        pts: 40,  emo: "🦀", say: "Boleh tahan!" },
    { min: 3,   key: "udang",   name: "Udang Galah",  pts: 60,  emo: "🦐", say: "Power!" },
    { min: 1.5, key: "sotong",  name: "Sotong",       pts: 80,  emo: "🦑", say: "Terer gila!" },
    { min: 0,   key: "emas",    name: "Sotong Emas",  pts: 100, emo: "👑", say: "SATU DALAM SEJUTA!" },
  ];
  // Tier = how unusual an answer is vs everyone else's answers: the share of players who gave a MORE common
  // answer. (Badminton at 66% -> nobody beat it -> Ikan Bilis; a deep cut that 96%+ of players out-commoned -> Sotong Emas.)
  const CUM = [.33, .63, .80, .92, .97];
  function rankTiers(q) {
    const tot = q.answers.reduce((s, a) => s + a.pct, 0) || 1; let cum = 0;
    q.answers.sort((x, y) => y.pct - x.pct);
    q.answers.forEach(a => { const c = cum / tot; a.tier = CUM.findIndex(t => c < t); if (a.tier < 0) a.tier = 5; cum += a.pct;
      a.gem = !!q.g && a.name === q.g; if (a.gem) a.tier = 5; });   // the 💎 Mutiara always scores top tier
    return q;
  }
  const tierFor = a => TIERS[a.tier];
  const $ = id => document.getElementById(id);
  const store = {
    get(k, d) { try { const v = localStorage.getItem("sotong:" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("sotong:" + k, JSON.stringify(v)); } catch {} }
  };
  const params = new URLSearchParams(location.search);
  const CUSTOM = params.has("custom") ? store.get("customSet", null) : null;
  const PRACTICE = !CUSTOM && params.has("practice");
  const ARCHIVE = (() => { const d = params.get("day"); if (CUSTOM || PRACTICE || !/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return null;
    const t = Date.parse(d), today = Date.parse(new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10));
    return t >= Date.UTC(2026, 0, 1) && t < today ? d : null; })();
  const OFFLINE = !!CUSTOM || PRACTICE || !!ARCHIVE; // modes that never touch daily progress or stats
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const img = (key, s, cls = "") => `<img class="px ${cls}" src="${Sprites.url(key, s)}" alt="">`;

  // ---- Daily seed (Malaysia time, UTC+8) ----
  const myt = () => new Date(Date.now() + 8 * 3600e3);
  const dayKey = () => myt().toISOString().slice(0, 10);
  const dayNumOf = d => Math.floor((Date.parse(d) - EPOCH) / 864e5) + 1;
  const dayNum = () => dayNumOf(ARCHIVE || dayKey());
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function todaysQuestions() {
    const r = rng(dayNum() * 2654435761), pool = SOTONG_QUESTIONS.map((q, i) => i);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    // variety: at most 2 questions from the same category per day
    const picked = [], perCat = {};
    for (const i of pool) { const c = SOTONG_QUESTIONS[i].c || "x"; if ((perCat[c] || 0) >= 2) continue; perCat[c] = (perCat[c] || 0) + 1; picked.push(i); if (picked.length === PER_DAY) break; }
    for (const i of pool) { if (picked.length >= PER_DAY) break; if (!picked.includes(i)) picked.push(i); }
    return picked.map(i => parse(SOTONG_QUESTIONS[i]));
  }
  function parse(q) {
    return rankTiers({ q: q.q, c: q.c || "", g: q.g || "", f: q.f || "", strip: q.strip || [], answers: q.a.map(s => {
      const [names, pct] = s.split(/:(?=[\d.]+$)/); const list = names.split("|");
      return { name: list[0], aliases: list, pct: +pct, prior: +pct };
    }) });
  }

  // Practice: random set, never today's questions, and avoid recently practised ones until the pool runs out
  function practiceQuestions() {
    const today = new Set(todaysQuestions().map(q => q.q));
    const pool = SOTONG_QUESTIONS.filter(q => !today.has(q.q));
    let seen = store.get("practiceSeen", []);
    let fresh = pool.filter(q => !seen.includes(q.q));
    if (fresh.length < PER_DAY) { seen = []; fresh = pool; }
    for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; }
    const pick = [], perCat = {};
    for (const q of fresh) { const c = q.c || "x"; if ((perCat[c] || 0) >= 2) continue; perCat[c] = (perCat[c] || 0) + 1; pick.push(q); if (pick.length === PER_DAY) break; }
    for (const q of fresh) { if (pick.length >= PER_DAY) break; if (!pick.includes(q)) pick.push(q); }
    store.set("practiceSeen", seen.concat(pick.map(q => q.q)));
    return pick.map(parse);
  }

  // ---- Matching ----
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
  // ignore leading AND trailing filler words from the question's strip list ("sungai pahang" / "pahang river" -> "pahang")
  const stripP = (s, strip) => { for (const p of strip) { if (s.startsWith(p + " ")) s = s.slice(p.length + 1); if (s.endsWith(" " + p)) s = s.slice(0, -(p.length + 1)); } return s.replace(/ /g, ""); };
  function lev(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { let prev = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] !== b[j - 1])); prev = t; } }
    return d[b.length];
  }
  function match(input, q) {
    const n = norm(input); if (!n) return null;
    const forms = [n.replace(/ /g, ""), stripP(n, q.strip)];
    let best = null, bestD = Infinity;
    for (const ans of q.answers) for (const al of ans.aliases) {
      const an = norm(al), cands = [an.replace(/ /g, ""), stripP(an, q.strip)];
      for (const f of forms) for (const c of cands) {
        if (!c) continue;
        const tol = c.length >= 12 ? 2 : c.length >= 5 ? 1 : 0, dist = f === c ? 0 : lev(f, c);   // strict enough for 900-answer lists
        if (dist <= tol && dist < bestD) { best = ans; bestD = dist; }
      }
    }
    return best;
  }

  function suggest(input, q) {
    const n = norm(input); if (n.length < 3) return null;
    const forms = [n.replace(/ /g, ""), stripP(n, q.strip)];
    let best = null, bestScore = 0;
    for (const ans of q.answers) for (const al of ans.aliases) {
      const an = norm(al), cands = [an.replace(/ /g, ""), stripP(an, q.strip)];
      for (const f of forms) for (const c of cands) {
        if (c.length < 4 || f.length < 3) continue;
        const sim = 1 - lev(f, c) / Math.max(f.length, c.length);
        // typo-level closeness, or the typed text clearly contains / is the start of the answer
        const contains = (c.length >= 5 && f.includes(c)) || (f.length >= 5 && c.startsWith(f));
        const score = contains ? Math.max(sim, .8) : sim;
        if (score >= .7 && score > bestScore) { best = ans; bestScore = score; }
      }
    }
    return best;
  }

  // ---- State ----
  let misses = [], locked = false;
  let qs = CUSTOM && CUSTOM.length ? CUSTOM.slice(0, 7).map(parse) : PRACTICE ? practiceQuestions() : todaysQuestions(), idx = 0, results = [], timer = null, deadline = 0;
  PER_DAY = qs.length;
  const MAX = PER_DAY * 100, today = dayKey();

  // ---- Live answer statistics: real players gradually refine the rarity estimates ----
  // Each answer starts from a familiarity-based estimate worth PRIOR_PLAYERS "virtual players";
  // real answers (frozen in a daily snapshot so everyone is scored the same) take over as play counts grow.
  const qidOf = s => { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
  const pid = (() => { let p = store.get("pid", null);
    if (!p) { p = ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/[^a-zA-Z0-9-]/g, "").slice(0, 36); store.set("pid", p); }
    return p; })();
  const PRIOR_PLAYERS = 120;
  let live = { enabled: false, scores: null };
  function applyLive(q, st) {
    if (!st || !st.n) return;
    q.answers.forEach(a => { const c = st.c[a.name] || 0; a.pct = +((PRIOR_PLAYERS * a.prior / 100 + c) / (PRIOR_PLAYERS + st.n) * 100).toFixed(a.prior < 1 ? 2 : 1); });
    q.liveN = st.n; rankTiers(q);
  }
  const liveReady = CUSTOM ? Promise.resolve() : (async () => {
    try {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 2500);
      const r = await fetch(`/api/stats?day=${today}&q=${qs.map(q => qidOf(q.q)).join(",")}`, { signal: ctl.signal }); clearTimeout(to);
      const j = await r.json(); if (!j.enabled) return;
      live = { enabled: true, scores: j.scores };
      qs.forEach(q => applyLive(q, j.q[qidOf(q.q)]));
    } catch {}
  })();
  const post = (path, data) => { if (!live.enabled) return;
    try { fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), keepalive: true }).catch(() => {}); } catch {} };

  // ---- Score distribution + "A-sian" grade on the results screen ----
  function scoreDistribution() {
    if (live.scores && live.scores.n >= 25 && !OFFLINE) {
      const h = live.scores.h, xs = []; for (const k in h) for (let i = 0; i < h[k]; i++) xs.push(+k + 5); return { xs, real: true };
    }
    // estimate: simulate players of varying boldness/skill answering today's questions
    const r = rng(dayNum() * 7919 + qs.length), xs = [];
    for (let p = 0; p < 4000; p++) {
      const bold = r() * .75, missP = .06 + r() * .38; let sc = 0;
      for (const q of qs) {
        if (r() < missP) continue;
        const w = q.answers.map(a => Math.pow(Math.max(a.pct, .05), 1 - bold)), tot = w.reduce((s, x) => s + x, 0);
        let u = r() * tot, k = 0; while (k < w.length - 1 && (u -= w[k]) > 0) k++;
        sc += TIERS[q.answers[k].tier].pts;
      }
      xs.push(sc);
    }
    return { xs, real: false };
  }
  const GRADES = [
    [85, "A-sian", "Mak dah share dalam group family! 📣"],
    [60, "B-sian", "\"Kenapa bukan A?\" 🤨"],
    [35, "C-sian", "Esok tuisyen tambahan. 📚"],
    [15, "D-sian", "Rotan dah standby… 🪵"],
    [0,  "F-sian", "Jangan balik rumah dulu. 🏃"],
  ];
  function renderDist(tot) {
    const { xs, real } = scoreDistribution(), n = xs.length;
    const below = xs.filter(x => x < tot).length + xs.filter(x => x === tot).length / 2, pctl = Math.round(below / n * 100);
    const g = GRADES.find(g => pctl >= g[0]); renderDist.pctl = pctl;
    const BINS = 28, bw = MAX / BINS, bins = Array(BINS).fill(0);
    xs.forEach(x => bins[Math.min(BINS - 1, Math.floor(x / bw))]++);
    const mine = Math.min(BINS - 1, Math.floor(tot / bw)), peak = Math.max(...bins) || 1;
    const cv = $("distCanvas"), W = BINS * 5, H = 40; cv.width = W; cv.height = H + 2;
    const c = cv.getContext("2d"); c.clearRect(0, 0, W, H + 2);
    bins.forEach((v, i) => { const h = Math.max(v ? 1 : 0, Math.round(v / peak * H));
      c.fillStyle = i === mine ? "#3ea35f" : "#c9b28a"; c.fillRect(i * 5, H - h, 4, h);
      if (i === mine) { c.fillStyle = "#1b1030"; c.fillRect(i * 5, H + 1, 4, 1); } });
    $("distMarker").style.left = ((mine + .5) / BINS * 100) + "%";
    $("distText").innerHTML = `Kau kalahkan <b>${pctl}%</b> pemain${real ? ` (${n} pemain hari ini)` : " <small>(anggaran)</small>"}`;
    $("resGrade").innerHTML = `<span class="g-label">Gred</span><b>${g[1]}</b><span class="g-sub">${g[2]}</span>`;
    return g[1];
  }
  const label = CUSTOM ? "Sotong Custom · Latihan" : PRACTICE ? "Sotong Latihan · Tak masuk rekod" : `Sotong #${dayNum()}${ARCHIVE ? " (arkib)" : ""} · ${new Date(ARCHIVE || today).toLocaleDateString("ms-MY", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}`;
  const total = () => results.reduce((a, r) => a + r.pts, 0);

  function show(id) { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id)); document.body.dataset.screen = id; }

  // ---- Rank ladder (lifetime daily points; practice never counts) ----
  const RANKS = [
    { min: 0,     name: "Budak Pantai", key: "bilis" },
    { min: 150,   name: "Nelayan Baru", key: "kembung" },
    { min: 450,   name: "Pencandat",    key: "ketam" },
    { min: 1000,  name: "Tekong Bot",   key: "udang" },
    { min: 2000,  name: "Juragan",      key: "penyu" },
    { min: 3500,  name: "Nakhoda",      key: "sotong" },
    { min: 6000,  name: "Laksamana",    key: "sotong" },
    { min: 10000, name: "Raja Laut",    key: "emas" },
  ];
  const rankOf = pts => { let i = 0; while (i + 1 < RANKS.length && pts >= RANKS[i + 1].min) i++; return i; };
  function renderRank(el) {
    const s = store.get("stats", { total: 0 }), pts = s.total || 0, i = rankOf(pts), r = RANKS[i], nx = RANKS[i + 1];
    const pct = nx ? Math.round((pts - r.min) / (nx.min - r.min) * 100) : 100;
    const up = store.get("rankUp", null), justUp = up && up.day === today;
    el.innerHTML = `${justUp ? `<div class="rk-up">NAIK PANGKAT! ${esc(RANKS[up.from].name)} ▶ ${esc(RANKS[up.to].name)}</div>` : ""}
      <div class="rk-row">${img(r.key, 3)}<div class="rk-main"><span class="rk-label">Pangkat ${i + 1}/${RANKS.length}</span><b>${r.name}</b>
      <div class="rk-bar"><i style="width:${pct}%"></i></div>
      <span class="rk-sub">${pts} mata${nx ? ` · ${nx.min - pts} lagi ke ${nx.name}` : " · Pangkat tertinggi!"}</span></div></div>`;
  }

  function renderStats(el) {
    const s = store.get("stats", { played: 0 });
    el.innerHTML = s.played ? `<div><b>${s.played}</b>Main</div><div><b>${s.streak}</b>Streak</div><div><b>${s.best}</b>Terbaik</div>
      <div><b>${Math.round(s.total / s.played)}</b>Purata</div>` : "";
  }

  function startQ() {
    const q = qs[idx];
    $("qCount").textContent = `${OFFLINE ? "Latihan" : "Soalan"} ${idx + 1}/${PER_DAY}`;
    $("scoreLive").textContent = `${total()} mata`;
    $("qText").textContent = q.q;
    $("answerInput").value = ""; locked = false; show("play"); $("answerInput").focus();
    misses = []; $("tries").innerHTML = ""; hideSuggest(); feedback("");
    Scene.cast();
    Scene.progress(total() / MAX, idx === 0 || !startQ.started); startQ.started = true;
    deadline = performance.now() + SECONDS * 1000;
    clearTimeout(expiryT); expiryT = setTimeout(expire, SECONDS * 1000 + 30); // backup if rAF is throttled
    cancelAnimationFrame(timer);
    const tick = () => {
      const ms = Math.max(0, deadline - performance.now()), left = ms / (SECONDS * 1000);
      $("timerBar").style.width = `${Math.ceil(left * 25) * 4}%`;
      $("timerBar").classList.toggle("low", left < .25);
      const sec = Math.ceil(ms / 1000);
      if (sec !== tick.last) { if (sec <= 5 && sec > 0) Sfx.tick(sec === 1); tick.last = sec; }
      $("timerNum").textContent = sec;
      if (ms <= 0) return expire();
      timer = requestAnimationFrame(tick);
    };
    tick();
  }

  let expiryT = null;
  function expire() { const v = $("answerInput").value; submit(match(v, qs[idx]) ? v : ""); }

  function attempt(text) {
    if (locked) return;
    text = (text || "").trim();
    const q = qs[idx];
    hideSuggest();
    if (!text) return shake();
    if (/[^\u0000-\u024F\u2018\u2019]/.test(text)) { feedback("English letters only, please"); return shake(); }
    if (match(text, q)) return submit(text);
    if (misses.some(m => norm(m) === norm(text))) { feedback(`You already tried "${esc(text)}"`); $("answerInput").value = ""; return shake(); }
    misses.push(text);
    $("tries").innerHTML = misses.map(m => `<span class="chip">✗ ${esc(m)}</span>`).join("");
    const near = suggest(text, q);
    if (near) { $("suggestText").innerHTML = `Did you mean <b>${esc(near.name)}</b>?`; $("suggestBox").dataset.name = near.name; $("suggestBox").hidden = false; feedback(""); }
    else feedback("Not on the list. Try again!");
    $("answerInput").value = "";
    shake();
  }
  function feedback(msg) { $("feedback").textContent = msg; }
  function hideSuggest() { $("suggestBox").hidden = true; }
  function shake() {
    Sfx.wrong();
    const el = $("answerInput"); el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
    try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch {}
    el.focus();
  }

  function submit(text) {
    if (locked) return; locked = true;
    cancelAnimationFrame(timer); clearTimeout(expiryT);
    text = (text || "").trim();
    const q = qs[idx], hit = match(text, q), t = hit && tierFor(hit);
    const r = { q: q.q, input: text, answer: hit && hit.name, pct: hit ? hit.pct : null, key: t ? t.key : null,
      emo: hit && hit.gem ? "💎" : t ? t.emo : "❌", pts: t ? t.pts : 0, misses: misses.slice(), gem: !!(hit && hit.gem) };
    results.push(r);
    if (!CUSTOM) post("/api/submit", { day: today, pid, qid: qidOf(q.q), ans: hit ? hit.name : "", miss: hit ? "" : (misses[misses.length - 1] || text) });
    if (!OFFLINE) store.set("progress", { day: today, results });
    Scene.reel(r.key);
    if (t) Sfx.correct(TIERS.indexOf(t)); else Sfx.miss();
    cinematic(q, r, t, (total() - r.pts) / MAX, total() / MAX);
  }

  // Full-screen swim moment: catch on the line -> camera dives -> sotong jets up -> reveal card
  let cineTimers = [], cineDone = null;
  function cinematic(q, r, t, before, after) {
    const depth = p => Math.max(0, Math.round((1 - p) * 70));
    $("swimTag").innerHTML = t
      ? `${img(t.key, 4)}<div><div class="tier">${t.name}</div><div class="pts">+${t.pts}</div>
         <div class="depth">${depth(before)}M ▲ ${depth(after)}M${after >= .999 ? " · DAPAT!" : ""}</div></div>`
      : `<div class="empty">🫧</div><div><div class="tier">Tak dapat apa-apa</div><div class="pts zero">+0</div>
         <div class="depth">Sotong kau stay ${depth(after)}M</div></div>`;
    $("swimTag").classList.toggle("gold", !!t && (t.key === "emas" || after >= .999));
    show("swim");
    cineTimers.forEach(clearTimeout);
    const token = {}; cineDone = token;
    const finish = () => { if (cineDone !== token) return; cineDone = null; cineTimers.forEach(clearTimeout); reveal(q, r, t); };
    token.finish = finish;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (t && !reduceMotion) cineTimers = [setTimeout(() => Scene.playSwim(before, after, t.key === "emas").then(finish), 850)];
    else if (t) { Scene.progress(after, true); cineTimers = [setTimeout(finish, 1300)]; }
    else { Scene.sad(); cineTimers = [setTimeout(finish, 1900)]; }
  }
  const skipCine = () => { if (!cineDone || document.body.dataset.screen !== "swim") return;
    if (Scene.swimming()) Scene.skipSwim(); else cineDone.finish(); };

  function reveal(q, r, t) {
    $("rQ").textContent = q.q;
    $("rVerdict").innerHTML = t
      ? `${img(t.key, 5, "pop")}<div class="tier">${r.gem ? "💎 <b>MUTIARA!</b> Jawapan terbaik soalan ini" : `Dapat <b>${t.name}</b>!`}</div><div class="pts">+${t.pts}</div><div class="say">${r.gem ? "Kau jumpa mutiara tersembunyi!" : t.say}</div>
         <div class="you">"${esc(r.answer)}" · ${q.liveN >= 30 ? `${r.pct}% daripada ${q.liveN} pemain` : `anggaran ${r.pct}% pemain`} jawab ini</div>`
      : `<div class="empty">🫧</div><div class="tier">Tak dapat apa-apa</div><div class="pts zero">+0</div>
         <div class="you">${r.misses && r.misses.length ? `Cubaan kau: ${r.misses.map(esc).join(", ")}` : "Tak sempat jawab"}</div>`;
    const max = q.answers[0].pct;
    // show the 25 most common answers, plus yours and the gem if they're further down the list
    const SHOW = 25, shown = q.answers.filter((a, i) => i < SHOW || a.name === r.answer || a.gem);
    const row = a => `<li class="${a.name === r.answer ? "mine" : ""}${a.gem ? " gem" : ""}" style="--w:${Math.round(a.pct / max * 25) * 4}%">
      ${img(tierFor(a).key, 2)}<span class="nm">${a.gem ? "💎 " : ""}${esc(a.name)}</span><span>${a.pct}%</span></li>`;
    const more = q.answers.length - shown.length;
    $("rList").innerHTML = shown.map(row).join("") + (more > 0 ? `<li class="more">… dan ${more} lagi jawapan yang diterima</li>` : "");
    $("rGem").innerHTML = q.g && !r.gem ? `💎 Mutiara soalan ini: <b>${esc(q.g)}</b>` : "";
    $("rGem").hidden = !q.g || r.gem;
    $("rFact").innerHTML = q.f ? `<b>Tahukah anda?</b> ${esc(q.f)}` : "";
    $("rFact").hidden = !q.f;
    $("nextBtn").textContent = idx + 1 < PER_DAY ? "Soalan seterusnya ▶" : "Tengok hasil tangkapan ▶";
    show("reveal");
  }

  function finish(fresh) {
    const tot = total();
    if (fresh && !OFFLINE) {
      const s = store.get("stats", { played: 0, streak: 0, best: 0, total: 0, last: null });
      const before = rankOf(s.total || 0), after = rankOf((s.total || 0) + tot);
      if (after > before) { store.set("rankUp", { day: today, from: before, to: after }); setTimeout(() => Sfx.fanfare(), 400); }
      const yesterday = new Date(Date.parse(today) - 864e5).toISOString().slice(0, 10);
      s.streak = s.last === yesterday ? s.streak + 1 : 1; s.last = today;
      s.played++; s.total += tot; s.best = Math.max(s.best, tot);
      store.set("stats", s); store.set("done", { day: today, results });
      post("/api/finish", { day: today, pid, score: tot });
    }
    Scene.idle(); Scene.progress(tot / MAX);
    $("resDate").textContent = label;
    $("resScore").textContent = tot; $("resMax").textContent = `/ ${MAX}`;
    if (ARCHIVE && fresh) store.set("arch:" + ARCHIVE, tot);
    const grade = renderDist(tot); finish.grade = grade;
    const pctl = renderDist.pctl;
    $("resRank").textContent = pctl >= 85 ? "Tangkapan Legenda! 👑" : pctl >= 60 ? "Tangkapan Hebat!" : pctl >= 35 ? "Boleh la tu!" : pctl >= 15 ? "Main safe je ni" : "Takpe, esok cuba lagi";
    $("resGrid").innerHTML = results.map(r => r.key ? img(r.key, 3) : `<span class="miss">✕</span>`).join("");
    $("resRecap").innerHTML = results.map(r => `<li>${r.key ? img(r.key, 2) : `<span class="miss sm">✕</span>`}<span>${esc(r.q)}<br><small>${esc(r.answer || (r.misses && r.misses.length ? "✗ " + r.misses.join(", ") : "—"))}</small></span><b>${r.pts}</b></li>`).join("");
    renderStats($("resStats"));
    renderRank($("resRankBox")); $("resRankBox").hidden = OFFLINE;
    $("shareBtn").hidden = OFFLINE;
    $("practiceNote").hidden = !OFFLINE;
    $("dailyLink").hidden = !OFFLINE;
    show("results"); countdown();
  }

  function countdown() {
    const now = myt(), next = new Date(now); next.setUTCHours(24, 0, 0, 0);
    const s = Math.floor((next - now) / 1000), p = n => String(n).padStart(2, "0");
    $("countdown").textContent = `${p(s / 3600 | 0)}:${p(s % 3600 / 60 | 0)}:${p(s % 60)}`;
    if (s <= 0 && !OFFLINE) return location.reload();
    setTimeout(countdown, 1000);
  }

  // ---- Wire up ----
  $("todayLabel").textContent = label;
  $("mascot").src = Sprites.url("sotong", 8);
  $("tierTable").innerHTML = TIERS.slice().reverse().map(t => `<tr><td>${img(t.key, 2)}</td><td>${t.name}</td><td>${t.pts}</td></tr>`).join("")
    + `<tr><td class="miss sm">✕</td><td>Salah / tak jawab</td><td>0</td></tr>`;
  renderStats($("homeStats"));
  renderRank($("homeRank")); $("homeRank").hidden = PRACTICE;
  $("howBtn").onclick = () => $("howDlg").showModal();
  $("answerForm").onsubmit = e => { e.preventDefault(); attempt($("answerInput").value); };
  $("swim").addEventListener("click", skipCine);
  const paintMute = () => { $("muteBtn").textContent = Sfx.muted ? "🔇" : "🔊"; $("muteBtn").setAttribute("aria-pressed", Sfx.muted ? "true" : "false"); };
  $("muteBtn").onclick = () => { Sfx.setMuted(!Sfx.muted); paintMute(); if (!Sfx.muted) Sfx.click(); };
  paintMute();
  addEventListener("pointerdown", () => Sfx.unlock(), { once: true });
  addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && document.body.dataset.screen === "swim") { e.preventDefault(); skipCine(); } });
  $("suggestYes").onclick = () => submit($("suggestBox").dataset.name);
  $("suggestNo").onclick = () => { hideSuggest(); feedback("Okay, try another answer!"); $("answerInput").focus(); };
  $("answerInput").addEventListener("input", () => $("answerInput").classList.remove("shake"));
  $("skipBtn").onclick = () => submit("");
  $("nextBtn").onclick = () => { idx++; idx < PER_DAY ? startQ() : finish(true); };
  $("shareBtn").onclick = async () => {
    const text = `${label.split(" · ")[0]} 🎣\n${results.map(r => r.emo).join("")}\n${total()}/${MAX} mata · Gred ${finish.grade || ""} · ${RANKS[rankOf(store.get("stats", { total: 0 }).total || 0)].name}\n${location.origin}${location.pathname}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); $("shareMsg").textContent = "Dah copy! Paste dalam group WhatsApp 😄"; } }
    catch { $("shareMsg").textContent = text; }
  };

  show("home"); Scene.idle();
  const goPractice = () => { location.href = "index.html?practice=1"; };
  $("practiceBtn").onclick = goPractice;
  $("practiceAgain").onclick = goPractice;
  const done = OFFLINE ? null : store.get("done", null), prog = OFFLINE ? null : store.get("progress", null);
  function openArchive() {
    const rows = [];
    for (let i = 1; i <= 14; i++) { const d = new Date(Date.parse(today) - i * 864e5).toISOString().slice(0, 10);
      if (Date.parse(d) < EPOCH) break;
      const sc = store.get("arch:" + d, null), dn = store.get("done", null);
      rows.push(`<a class="arch-row" href="index.html?day=${d}"><span>#${dayNumOf(d)} · ${new Date(d).toLocaleDateString("ms-MY", { day: "numeric", month: "short", timeZone: "UTC" })}</span>
        <b>${sc != null ? sc + " mata" : "Main ▶"}</b></a>`); }
    $("archList").innerHTML = rows.join("") || "<p>Belum ada arkib.</p>";
    $("archDlg").showModal();
  }
  $("archBtn").onclick = openArchive; $("archBtn2").onclick = openArchive;
  if (ARCHIVE) {
    $("startBtn").textContent = "▶ Main Arkib";
    $("homeTag").innerHTML = `Arkib: soalan ${new Date(ARCHIVE).toLocaleDateString("ms-MY", { day: "numeric", month: "long", timeZone: "UTC" })}.<br>Markah <b>tak</b> dikira dalam streak atau statistik.`;
    $("backDaily").hidden = false; $("homeRank").hidden = true;
  }
  if (PRACTICE) {
    $("startBtn").textContent = "▶ Mula Latihan";
    $("homeTag").innerHTML = "Mod latihan: 7 soalan rawak.<br>Markah <b>tak</b> dikira dalam streak atau statistik.";
    $("backDaily").hidden = false;
  }
  if (done && done.day === today) {
    results = done.results;
    $("startBtn").textContent = "Tengok tangkapan hari ini"; $("startBtn").onclick = () => finish(false);
    $("practiceBtn").hidden = false;
  }
  else {
    if (prog && prog.day === today) { results = prog.results; idx = results.length; }
    $("startBtn").onclick = async () => { $("startBtn").disabled = true;
      await Promise.race([liveReady, new Promise(r => setTimeout(r, 1500))]);
      $("startBtn").disabled = false; idx < PER_DAY ? startQ() : finish(true); };
    if (!store.get("seenHow", false)) { store.set("seenHow", true); $("howDlg").showModal(); }
  }
})();
