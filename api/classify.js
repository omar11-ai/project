export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not configured in environment variables." });
  }

  try {
    const { imageBase64, mode } = req.body || {};
    if (!imageBase64) {
      return res.status(400).json({ error: "Missing imageBase64" });
    }
    const base64Data = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
    const mimeMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";

    const prompt = mode === "bags"
      ? `You are an AI Waste Audit assistant for MMU Cyberjaya. Count the total number of tied garbage/cleanup bags visible in this photo. Return ONLY valid JSON with keys:
         "category": "Bag Audit",
         "sub_category": "Batch Bag Count",
         "item_name": "Cleanup Sweep Group Bags",
         "bag_count": <integer estimate>,
         "disposal_guidance": "<short actionable instruction>",
         "eco_fact": "<short 1-sentence environmental fact>"`
      : `You are an AI Waste Audit assistant for MMU Cyberjaya. Identify the litter item in this photo. Return ONLY valid JSON with keys:
         "category": "Recyclable" or "General Waste",
         "sub_category": "Plastic (PET)" or "Aluminum" or "Paper" or "Non-Recyclable",
         "item_name": "<short item name>",
         "bag_count": 0,
         "disposal_guidance": "<short actionable sorting instruction>",
         "eco_fact": "<short 1-sentence environmental fact>"`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } }
            ]
          }],
          generationConfig: { responseMimeType: "application/json" }
        })
      }
    );

    const data = await geminiRes.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return res.status(502).json({ error: "No classification returned from VLM", raw: data });
    }
    return res.status(200).json(JSON.parse(text));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
