// POST /api/finish {day, pid, score}: adds one finished daily score (0..700) to the day's histogram.
const S = require("./_store");
module.exports = async (req, res) => {
  if (req.method !== "POST") return S.send(res, 405, { error: "POST only" });
  if (!S.enabled) return S.send(res, 200, { enabled: false });
  try {
    if (await S.rateLimited(req)) return S.send(res, 429, { error: "slow down" });
    const b = await S.body(req), score = Math.round(+b.score);
    if (!S.validDay(b.day) || !S.validPid(b.pid) || !(score >= 0 && score <= 700)) return S.send(res, 400, { error: "bad input" });
    const [first] = await S.pipeline([["SET", `done:${b.day}:${b.pid}`, "1", "NX", "EX", 3 * 86400]]);
    if (first !== "OK") return S.send(res, 200, { ok: true, counted: false });
    await S.pipeline([["HINCRBY", `scores:${b.day}`, String(Math.floor(score / 10) * 10), 1], ["HINCRBY", `scores:${b.day}`, "__n", 1], ["EXPIRE", `scores:${b.day}`, 30 * 86400]]);
    S.send(res, 200, { ok: true, counted: true });
  } catch (e) { S.send(res, 200, { ok: false }); }
};
