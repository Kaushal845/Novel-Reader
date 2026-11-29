// Vercel serverless function: replaces the /api/state endpoint of server.py.
// Reading progress is kept in a free Upstash Redis database (one hash field per book).
const KEY = "reading_state";
const MAX_BODY = 8192;
const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(cmd) {
  const r = await fetch(REDIS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || `Redis HTTP ${r.status}`);
  return j.result;
}

// Same rules as _valid_reading_state() in server.py
function validState(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  const { book, page, total, ts } = d;
  if (typeof book !== "string" || !book || book.length > 1024) return null;
  if (book.includes("\\") || book.includes(":") || book.split("/").some(p => p === "" || p === "." || p === "..")) return null;
  if (!book.toLowerCase().endsWith(".pdf")) return null;
  if (![page, total, ts].every(Number.isInteger)) return null;
  if (page < 1 || total < 1 || page > total || ts < 0) return null;
  return { book, page, total, ts };
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
    return typeof req.body === "string" ? req.body : JSON.stringify(req.body);
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const configured = !!(REDIS_URL && REDIS_TOKEN);

  try {
    if (req.method === "GET") {
      if (!configured) {                     // site still works (local progress only) until Redis is connected
        res.setHeader("X-State-Storage", "not-configured");
        return res.status(200).json({ books: {} });
      }
      const flat = (await redis(["HGETALL", KEY])) || [];
      const books = {};
      for (let i = 0; i + 1 < flat.length; i += 2) {
        try {
          const v = JSON.parse(flat[i + 1]);
          const ok = validState({ book: flat[i], ...v });
          if (ok) books[flat[i]] = { page: ok.page, total: ok.total, ts: ok.ts };
        } catch { /* skip bad entry */ }
      }
      return res.status(200).json({ books });
    }

    if (req.method === "POST") {
      if (!configured) return res.status(503).send("Reading-state storage is not configured");
      const raw = await readBody(req);
      if (raw.length > MAX_BODY) return res.status(413).send("State payload too large");
      let payload;
      try { payload = JSON.parse(raw); } catch { return res.status(400).send("Invalid JSON"); }
      const state = validState(payload);
      if (!state) return res.status(400).send("Invalid reading state");

      const prevRaw = await redis(["HGET", KEY, state.book]);
      let prev = null;
      try { prev = prevRaw ? JSON.parse(prevRaw) : null; } catch {}
      if (!prev || state.ts >= (Number.isInteger(prev.ts) ? prev.ts : -1)) {
        await redis(["HSET", KEY, state.book, JSON.stringify({ page: state.page, total: state.total, ts: state.ts })]);
      }
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).send("Method not allowed");
  } catch (e) {
    console.error(e);
    return res.status(500).send(req.method === "GET" ? "Could not read reading state" : "Could not save reading state");
  }
};
