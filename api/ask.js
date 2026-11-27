// POST /api/ask: takes {question, history} and returns the policy-grounded answer with token and cost details.
import { askGemini } from "../lib/gemini.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });

  const question = (req.body?.question || "").trim();
  if (!question) return res.status(400).json({ error: "Please type a question." });

  // Keep only the last 10 well-formed turns so requests stay small.
  const history = (Array.isArray(req.body?.history) ? req.body.history : [])
    .filter((m) => (m.role === "user" || m.role === "model") && typeof m.text === "string")
    .slice(-10);

  try {
    return res.status(200).json(await askGemini(question, history));
  } catch (err) {
    return res.status(502).json({ error: err.message || "Could not reach Gemini." });
  }
}
