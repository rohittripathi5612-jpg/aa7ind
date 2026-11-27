# Ask HR: rules for the coding agent

## The product
Ask HR is a small web app for employees of Meridian Technologies (a fictional company). An employee logs in, asks a question about leave or work from home, and gets a short answer based on the HR policies and their own leave record.

## Stack (do not change)
- Plain HTML, CSS and JavaScript in the browser. No React, no Next.js, no build step.
- Server code only in the `api/` folder (Vercel serverless functions, Node, ES modules, `export default async function handler(req, res)`). Shared server code goes in `lib/`.
- No npm packages. Call Gemini and Supabase with `fetch`. In the browser, load Supabase with `import { createClient } from "https://esm.sh/@supabase/supabase-js@2"`.
- Gemini REST endpoint: `https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent`, key in the `x-goog-api-key` header.
- Model name comes from `process.env.MODEL`, default `gemini-flash-latest`.
- The Gemini key is read ONLY on the server from `process.env.GEMINI_API_KEY`. Never write a key into any file.
- Deploy with: `npx vercel --prod --yes`

## How to work with me
- Do one exercise at a time. Change only what the exercise asks.
- Keep every file short and simple. Put a one-line comment at the top of each file saying what it does.
- When it works, commit: `git add -A && git commit -m "exNN: what changed"`.
- If something fails, tell me the error in plain words and what you changed to fix it.
- At the end of each exercise, tell me in 3 lines what you built and how to test it.
