// Minimal Upstash Redis REST client. Works with Vercel's Upstash/KV integration env vars.
// If no database is configured, `enabled` is false and every endpoint reports that, so the game falls back to estimates.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const enabled = !!(URL_ && TOKEN);

async function pipeline(cmds) {
  if (!enabled || !cmds.length) return [];
  const r = await fetch(URL_.replace(/\/$/, "") + "/pipeline", {
    method: "POST", headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" }, body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error("store " + r.status);
  return (await r.json()).map(x => x.result);
}
const hashToObj = arr => { const o = {}; for (let i = 0; arr && i < arr.length; i += 2) o[arr[i]] = +arr[i + 1]; return o; };

// Malaysia "today" / "yesterday" (UTC+8), so requests can only write to current days
const mytDay = (offset = 0) => new Date(Date.now() + 8 * 3600e3 + offset * 864e5).toISOString().slice(0, 10);
const validDay = d => d === mytDay(0) || d === mytDay(-1);
const validQid = q => /^[a-z0-9]{4,14}$/.test(q || "");
const validPid = p => /^[a-zA-Z0-9-]{8,40}$/.test(p || "");
const clean = (s, n = 80) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9 '&.-]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

async function rateLimited(req, limit = 90) {
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "anon";
  const key = "rl:" + ip + ":" + Math.floor(Date.now() / 60000);
  const [n] = await pipeline([["INCR", key], ["EXPIRE", key, 120]]);
  return n > limit;
}
async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }
  return await new Promise(res => { let d = ""; req.on("data", c => d += c); req.on("end", () => { try { res(JSON.parse(d || "{}")); } catch { res({}); } }); });
}
const send = (res, code, obj) => { res.statusCode = code; res.setHeader("Content-Type", "application/json"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(obj)); };

module.exports = { enabled, pipeline, hashToObj, mytDay, validDay, validQid, validPid, clean, rateLimited, body, send };
