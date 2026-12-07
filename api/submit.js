// POST /api/submit {day, pid, qid, ans, miss}
// Records one answer per anonymous player per question per day. `ans` is the matched answer's display name
// (never the raw text). `miss` is an optional cleaned near-miss guess, used only to find missing valid answers.
const S = require("./_store");
module.exports = async (req, res) => {
  if (req.method !== "POST") return S.send(res, 405, { error: "POST only" });
  if (!S.enabled) return S.send(res, 200, { enabled: false });
  try {
    if (await S.rateLimited(req)) return S.send(res, 429, { error: "slow down" });
    const b = await S.body(req);
    if (!S.validDay(b.day) || !S.validQid(b.qid) || !S.validPid(b.pid)) return S.send(res, 400, { error: "bad input" });
    const [first] = await S.pipeline([["SET", `seen:${b.day}:${b.pid}:${b.qid}`, "1", "NX", "EX", 2 * 86400]]);
    if (first !== "OK") return S.send(res, 200, { ok: true, counted: false });
    const ans = String(b.ans || "").slice(0, 80), cmds = [["HINCRBY", `all:${b.qid}`, "__n", 1]];
    cmds.push(["HINCRBY", `all:${b.qid}`, ans || "__miss", 1]);
    const miss = S.clean(b.miss, 40);
    if (!ans && miss.length >= 3) cmds.push(["HINCRBY", `misses:${b.qid}`, miss, 1]);
    await S.pipeline(cmds);
    S.send(res, 200, { ok: true, counted: true });
  } catch (e) { S.send(res, 200, { ok: false }); }
};
