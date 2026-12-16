export default async function handler(req, res) {
  const url = (process.env.SUPABASE_URL || "").trim().replace(/\/$/, "");
  const key = (process.env.SUPABASE_ANON_KEY || "").trim();
  if (!url || !key) {
    return res.status(500).json({ error: "Missing SUPABASE_URL or SUPABASE_ANON_KEY in Vercel." });
  }

  const headers = {
    "apikey": key,
    "Content-Type": "application/json"
  };
  if (key.startsWith("eyJ")) {
    headers["Authorization"] = `Bearer ${key}`;
  }

  const endpoint = `${url}/rest/v1/waste_logs`;

  try {
    if (req.method === "GET") {
      const r = await fetch(`${endpoint}?select=*&order=created_at.desc&limit=250`, { headers });
      const text = await r.text();
      if (!r.ok) return res.status(r.status).json({ error: text });
      return res.status(200).json(JSON.parse(text));
    }

    if (req.method === "POST") {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { ...headers, "Prefer": "return=representation" },
        body: JSON.stringify(req.body)
      });
      const text = await r.text();
      if (!r.ok) return res.status(r.status).json({ error: text });
      return res.status(200).json(JSON.parse(text));
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
