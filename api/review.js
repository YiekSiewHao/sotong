// GET /api/review?key=ADMIN_KEY&q=qid  -> most common rejected guesses for a question (to add missing valid answers).
const S = require("./_store");
module.exports = async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (!process.env.ADMIN_KEY || url.searchParams.get("key") !== process.env.ADMIN_KEY) return S.send(res, 403, { error: "forbidden" });
  if (!S.enabled) return S.send(res, 200, { enabled: false });
  const q = url.searchParams.get("q");
  if (!S.validQid(q)) return S.send(res, 400, { error: "bad q" });
  const [m, a] = await S.pipeline([["HGETALL", `misses:${q}`], ["HGETALL", `all:${q}`]]);
  const top = Object.entries(S.hashToObj(m)).sort((x, y) => y[1] - x[1]).slice(0, 50);
  S.send(res, 200, { q, misses: top, answers: S.hashToObj(a) });
};
