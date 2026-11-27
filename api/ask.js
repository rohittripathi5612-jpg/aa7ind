// POST /api/ask: sends the employee's question to Gemini and returns {answer}.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });

  const question = (req.body?.question || "").trim();
  if (!question) return res.status(400).json({ error: "Please type a question." });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "The server has no GEMINI_API_KEY set." });

  const model = process.env.MODEL || "gemini-flash-latest";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are Ask HR for Meridian Technologies. Answer leave and work-from-home questions briefly and kindly." }] },
        contents: [{ role: "user", parts: [{ text: question }] }],
      }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data.error?.message || "Gemini returned an error." });

    const answer = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
    if (!answer) return res.status(502).json({ error: "Gemini sent back an empty answer." });
    return res.status(200).json({ answer });
  } catch (err) {
    return res.status(500).json({ error: "Could not reach Gemini." });
  }
}
