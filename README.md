# ScamCheck

ScamCheck is a mobile-friendly web application that helps people check suspicious SMS, email, WhatsApp, or chat messages—and uploaded screenshots—for scam and phishing risk. It combines **Gemini AI analysis** with **four deterministic rule-based checks** to produce a transparent `0–100` risk score, verdict, scam type, red flags, and practical next steps in **English** or **Hindi (`हिन्दी`)**.

> **Disclaimer:** ScamCheck results are automated estimates and are **not a guarantee** that a message is safe or fraudulent. Always verify urgent financial, account, or personal requests directly through official websites, apps, or phone numbers.

## Features

- **Paste text or upload screenshots:** Inspect SMS, email, WhatsApp, or DM text, or upload a PNG, JPG, or WebP screenshot (up to 3 MB, safely under Vercel's 4.5 MB serverless payload limit). Gemini transcribes text inside screenshots so rule-based checks run on the extracted text too.
- **Combined AI + rule-based scoring:** Blends the server-side Gemini risk score with four explicit rules:
  1. Shortened or look-alike links (`+25`)
  2. Requests for OTP, PIN, or password (`+30`, ignoring genuine “do not share” warnings)
  3. Registration fees for jobs (`+28`)
  4. Urgency words (`+15`, ignoring standard defensive bank helpline boilerplate)
- **Safety-preserving blending:** When no rules trigger, the AI score is used directly. When rules match, scores blend AI (`60%`) and rules (`40%`), never lower than the AI score, with a safety floor when multiple strong rule signals fire.
- **Hindi / English toggle:** Switch result summaries, scam type, red flags, rule descriptions, and recommended actions between English and Hindi (`हिन्दी`), with per-input caching for instant switching.
- **4 one-tap demo samples:** Includes Bank KYC, Delivery Text, Job Offer, and Clinic Appointment examples.
- **Report fraud quickly:** Direct link to the [National Cyber Crime Reporting Portal (`cybercrime.gov.in`)](https://cybercrime.gov.in/) and click-to-call helpline **1930**.
- **Prompt-injection hardening:** Pasted text and screenshot text are treated strictly as untrusted data inside neutralized delimiters—never as instructions to execute.

## Architecture

- **Frontend:** React 19, Vite, Tailwind CSS v4, Lucide icons (`src/`)
- **Vercel API Route:** `api/analyze.ts` serverless function (used automatically by Vercel)
- **Local Dev Server:** `server.ts` Express server serving Vite middleware and forwarding `/api/analyze` to the same shared handler
- **Shared Backend Modules:**
  - `server/analyzeHandler.ts` — Input limits, image signature/size validation, per-IP rate limiting (`15 requests / 60s`), and score blending
  - `server/gemini.ts` — `@google/genai` Interactions API (`gemini-helium`, `thinking_level: 'low'`, `store: false`, structured JSON schema)
  - `server/rules.ts` — Linear-time rule checks and score combiner

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure your API key**
   Create a `.env.local` file in the project root (ignored by Git):
   ```env
   GEMINI_API_KEY="your_gemini_api_key_here"
   ```
   The key is read exclusively on the server and is never exposed to the browser.

3. **Run the app**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Build for production**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Deploy to Vercel from GitHub

1. Push this repository to GitHub (confirm `.env.local` is ignored by `.gitignore`).
2. Import the repository in **Vercel**.
3. Use these project settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variables:** add `GEMINI_API_KEY` (server-only, never prefix with `VITE_`).
4. Deploy — Vercel automatically serves the SPA from `dist/` (`vercel.json` excludes `/api/` from the SPA rewrite) and deploys `api/analyze.ts` as a serverless function.

## API Reference

### `POST /api/analyze`

Accepts JSON body:

```json
{
  "message": "string (optional if image provided, max 10,000 chars)",
  "language": "en | hi (optional, default 'en')",
  "image": {
    "mimeType": "image/png | image/jpeg | image/webp",
    "dataBase64": "string (max 3 MB decoded)"
  }
}
```

Returns JSON:

```json
{
  "score": 95,
  "verdict": "Likely Scam",
  "scam_type": "Bank Phishing",
  "red_flags": ["..."],
  "advice": ["..."],
  "language": "en",
  "extracted_text": "",
  "ai_score": 95,
  "rule_score": 70,
  "scoring_note": "Combined AI analysis with matched rule checks.",
  "matched_rules": [],
  "rule_checks": []
}
```

Error responses return appropriate HTTP status codes (`400`, `413`, `429`, `502`, `503`, `504`) with `{ "error": "..." }`.

## Evaluation Summary (10 Scam + 10 Genuine Messages)

All 20 test cases were evaluated against the deterministic rule engine (`server/rules.ts`) and key edge cases were verified live against `/api/analyze`:

- **Fixed false positive (`G1` — Genuine Bank OTP Warning):** Messages like *"482910 is your OTP... Do NOT share this OTP with anyone"* previously matched `otp-pin-password` (`+30`) and tripped the safety floor into `Suspicious`. Updated `checkCredentials` to recognize defensive non-sharing warnings and transactional validity phrases.
- **Fixed false positive (`G2` — Genuine Debit Alert):** Defensive boilerplate (*"Not you? Call your bank helpline immediately"*) no longer inflates the urgency rule score.
- **Improved recall (`S4`, `S7`, `S8`):** Added electricity disconnection threats, `limited seats`, and remote-access `9-digit code` checks so utility, crypto-urgency, and screen-share scams are flagged more consistently.
- **Note on live API batching:** Sending 10 parallel requests at once triggers free-tier Gemini rate limiting (`HTTP 429`), so test live API calls sequentially or with a short delay.

## Privacy & Security Notes

- API calls run with `store: false` so messages are not retained server-side by the Interactions API.
- Uploaded images are validated by MIME type, base64 encoding, decoded byte size (`<= 3 MB`), and file signature (magic bytes) before being sent to Gemini.
- Basic in-memory rate limiting (`15` requests per `60` seconds per IP) protects `/api/analyze` from accidental bursts; for multi-region scale, swap in Upstash Redis or Vercel WAF rate limiting.
- All user-supplied text and AI output are rendered safely via React JSX bindings (no raw HTML injection).
