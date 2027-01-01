export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const baseUrl = (process.env.AI_BASE_URL || "https://www.freeai.com/api/v1").trim().replace(/\/$/, "");
  const apiKey = (process.env.AI_API_KEY || process.env.ILMU_API_KEY || "").trim();
  const model = (process.env.AI_MODEL || "auto/coding:free").trim();

  if (!apiKey) {
    return res.status(500).json({ error: "AI_API_KEY is missing in Vercel Environment Variables." });
  }

  try {
    const { imageBase64, mode } = req.body || {};
    if (!imageBase64) {
      return res.status(400).json({ error: "Missing imageBase64" });
    }

    const prompt = mode === "bags"
      ? `You are an AI Waste Audit assistant. Look carefully at this photo and count the garbage/cleanup bags visible. Return ONLY valid JSON (no markdown) with exact keys:
         {"category":"Bag Audit","sub_category":"Batch Bag Count","item_name":"Cleanup Group Bags","bag_count":<integer>,"disposal_guidance":"<short actionable instruction>","eco_fact":"<short 1-sentence eco fact>"}`
      : `You are an AI Waste Audit assistant. Look carefully at the object in this photo and identify what it actually is (e.g., paper, plastic bottle, aluminum can, food wrapper, cardboard, etc.). Return ONLY valid JSON (no markdown) with exact keys:
         {"category":"Recyclable" or "General Waste","sub_category":"Plastic (PET)" or "Aluminum" or "Paper" or "Non-Recyclable","item_name":"<exact short name of item in photo>","bag_count":0,"disposal_guidance":"<short actionable sorting instruction>","eco_fact":"<short 1-sentence eco fact>"}`;

    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: imageBase64 } }
            ]
          }
        ],
        temperature: 0.1,
        max_tokens: 300
      })
    });

    const data = await resp.json();
    if (!resp.ok) {
      return res.status(resp.status).json({ error: data?.error?.message || JSON.stringify(data) });
    }
    const rawText = data?.choices?.[0]?.message?.content || "";
    const cleanJson = rawText.replace(/```json|```/g, "").trim();
    const match = cleanJson.match(/\{[\s\S]*\}/);
    if (!match) {
      return res.status(502).json({ error: "Invalid JSON from AI: " + rawText.slice(0, 120) });
    }
    return res.status(200).json(JSON.parse(match[0]));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
