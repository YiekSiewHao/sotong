// GET /api/stats?day=YYYY-MM-DD&q=qid1,qid2,...
// Returns answer counts per question from a snapshot frozen at the first request of the day
// (so everyone playing that day is scored against the same numbers), plus today's score histogram.
const S = require("./_store");
module.exports = async (req, res) => {
  if (!S.enabled) return S.send(res, 200, { enabled: false });
  try {
    const url = new URL(req.url, "http://x"), day = url.searchParams.get("day");
    const qids = (url.searchParams.get("q") || "").split(",").filter(S.validQid).slice(0, 12);
    if (!S.validDay(day)) return S.send(res, 400, { error: "bad day" });
    const snaps = await S.pipeline(qids.map(q => ["HGETALL", `snap:${day}:${q}`]));
    const missing = qids.filter((q, i) => !snaps[i] || !snaps[i].length);
    if (missing.length) {
      const alls = await S.pipeline(missing.map(q => ["HGETALL", `all:${q}`]));
      const cmds = [];
      missing.forEach((q, i) => {
        const fields = alls[i] && alls[i].length ? alls[i] : ["__n", "0"];
        cmds.push(["HSET", `snap:${day}:${q}`, ...fields], ["EXPIRE", `snap:${day}:${q}`, 3 * 86400]);
        snaps[qids.indexOf(q)] = fields;
      });
      await S.pipeline(cmds);
    }
    const [scores] = await S.pipeline([["HGETALL", `scores:${day}`]]);
    const out = {};
    qids.forEach((q, i) => { const o = S.hashToObj(snaps[i]); const n = o.__n || 0; delete o.__n; delete o.__miss; out[q] = { n, c: o }; });
    const sh = S.hashToObj(scores), sn = sh.__n || 0; delete sh.__n;
    S.send(res, 200, { enabled: true, day, q: out, scores: { n: sn, h: sh } });
  } catch (e) { S.send(res, 200, { enabled: false, error: "store unavailable" }); }
};
