// POST /api/ask: sends the employee's question to Gemini and returns {answer}.
const BUSY = [429, 500, 503];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function callGemini(model, key, question) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: "You are Ask HR for Meridian Technologies. Answer leave and work-from-home questions briefly and kindly." }] },
      contents: [{ role: "user", parts: [{ text: question }] }],
    }),
  });
  return { status: r.status, data: await r.json() };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });

  const question = (req.body?.question || "").trim();
  if (!question) return res.status(400).json({ error: "Please type a question." });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "The server has no GEMINI_API_KEY set." });

  // Try the main model twice, then a lighter backup model, if Gemini is busy.
  const main = process.env.MODEL || "gemini-flash-latest";
  const tries = [main, main, "gemini-flash-lite-latest"];

  try {
    let last;
    for (let i = 0; i < tries.length; i++) {
      if (i > 0) await wait(1000 * i);
      last = await callGemini(tries[i], key, question);
      if (!BUSY.includes(last.status)) break;
    }
    const { status, data } = last;
    if (BUSY.includes(status)) return res.status(503).json({ error: "Gemini is very busy right now. Please try again in a minute." });
    if (status !== 200) return res.status(502).json({ error: data.error?.message || "Gemini returned an error." });

    const answer = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
    if (!answer) return res.status(502).json({ error: "Gemini sent back an empty answer." });
    return res.status(200).json({ answer });
  } catch (err) {
    return res.status(500).json({ error: "Could not reach Gemini." });
  }
}
