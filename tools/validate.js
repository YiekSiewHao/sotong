// Quality gate for questions.js. Run: node tools/validate.js
// Rules: >= 20 answers, >= 5 of 6 tiers covered, a fact, a category, a gem that exists, no alias used by two answers.
global.window = {}; require("../questions.js");
const Q = window.SOTONG_QUESTIONS, CUM = [.33, .63, .80, .92, .97], MIN = 20;
const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]/gu, "");
let fails = 0; const fail = (q, m) => { fails++; console.log("✗", q.q.slice(0, 60), "→", m); };
for (const q of Q) {
  if (!q.c) fail(q, "no category");
  if (!q.f) fail(q, "no fact");
  if (q.a.length < MIN) fail(q, `only ${q.a.length} answers (min ${MIN})`);
  const parsed = q.a.map(s => { const m = s.match(/^(.*):([\d.]+)$/); return m ? { names: m[1].split("|"), p: +m[2] } : null; });
  if (parsed.some(x => !x)) { fail(q, "malformed answer"); continue; }
  if (q.g && !parsed.some(x => x.names[0] === q.g)) fail(q, `gem "${q.g}" not in answers`);
  const tot = parsed.reduce((s, x) => s + x.p, 0); let cum = 0; const tiers = new Set();
  [...parsed].sort((a, b) => b.p - a.p).forEach(x => { const c = cum / tot; tiers.add(CUM.findIndex(t => c < t)); cum += x.p; });
  if (tiers.size < 5) fail(q, `covers only ${tiers.size} tiers`);
  const seen = {};
  parsed.forEach(x => x.names.forEach(al => { const k = norm(al); if (!k) return; if (seen[k] && seen[k] !== x.names[0]) fail(q, `alias "${al}" used by "${seen[k]}" and "${x.names[0]}"`); seen[k] = x.names[0]; }));
}
const n = Q.reduce((s, q) => s + q.a.length, 0);
console.log(`${Q.length} questions, ${n} answers, avg ${(n / Q.length).toFixed(1)} per question — ${fails ? fails + " problem(s)" : "all checks passed ✓"}`);
process.exit(fails ? 1 : 0);
