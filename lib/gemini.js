// lib/gemini.js: calls Gemini with the HR policies as the system prompt and works out the cost in rupees.
import { POLICIES } from "./policies.js";

// Prices in USD per million tokens, and the exchange rate. Change them only here.
export const PRICES = { input: 0.30, cached: 0.03, output: 2.50 };
export const USD_TO_INR = 88;

const SYSTEM_PROMPT = `You are Ask HR, the HR assistant for Meridian Technologies.
Answer ONLY from the HR documents below. Keep answers short and friendly.
Rules:
- An HR circular overrides the policy clause it amends from its effective date. Use the latest rule.
- Mention the clause you used, e.g. (HR-POL-02 clause 6.2) or (HR-CIR-2026-03 section 2).
- If the answer depends on something you don't know (grade, role, dates), say what it depends on.
- If the documents do not cover the question, say so and suggest the People Operations helpdesk in PeopleHub. Never guess.

HR DOCUMENTS:
${POLICIES}`;

const BUSY = [429, 500, 503];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Turns Gemini's usageMetadata into token counts and a rupee cost.
export function costOf(usage = {}) {
  const prompt = usage.promptTokenCount || 0;
  const cached = usage.cachedContentTokenCount || 0;
  const output = (usage.candidatesTokenCount || 0) + (usage.thoughtsTokenCount || 0);
  const usd = ((prompt - cached) * PRICES.input + cached * PRICES.cached + output * PRICES.output) / 1e6;
  return { tokensIn: prompt, tokensCached: cached, tokensOut: output, inr: usd * USD_TO_INR };
}

async function call(model, key, contents) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] }, contents }),
  });
  return { status: r.status, data: await r.json() };
}

// history: [{role:"user"|"model", text}]. Returns {answer, model, ...cost} or throws an Error with a friendly message.
export async function askGemini(question, history = []) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("The server has no GEMINI_API_KEY set.");

  const contents = [...history, { role: "user", text: question }].map((m) => ({ role: m.role, parts: [{ text: m.text }] }));

  // Try the main model twice, then a lighter backup model, if Gemini is busy.
  const main = process.env.MODEL || "gemini-flash-latest";
  const tries = [main, main, "gemini-flash-lite-latest"];
  let res, model;
  for (let i = 0; i < tries.length; i++) {
    if (i > 0) await wait(1000 * i);
    model = tries[i];
    res = await call(model, key, contents);
    if (!BUSY.includes(res.status)) break;
  }
  if (BUSY.includes(res.status)) throw new Error("Gemini is very busy right now. Please try again in a minute.");
  if (res.status !== 200) throw new Error(res.data.error?.message || "Gemini returned an error.");

  const answer = res.data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
  if (!answer) throw new Error("Gemini sent back an empty answer.");
  return { answer, model: res.data.modelVersion || model, ...costOf(res.data.usageMetadata) };
}
