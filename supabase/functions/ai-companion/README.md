# AI Portfolio Companion — Supabase Edge Function

Edge function powering live Gemini responses for **AICompanionModal** (`src/components/UI/AICompanionModal.jsx`).

## 1. Set Secrets in Supabase

```bash
supabase secrets set GEMINI_API_KEY=your_gemini_api_key_here
# Optional model override (default: gemini-2.5-flash)
supabase secrets set GEMINI_MODEL=gemini-2.5-flash
```

## 2. Deploy Edge Function

```bash
supabase functions deploy ai-companion --no-verify-jwt
```

## 3. Configure Frontend `.env` / Vercel

```env
VITE_AI_COMPANION_ENDPOINT=https://<your-project-ref>.supabase.co/functions/v1/ai-companion
```

If `VITE_AI_COMPANION_ENDPOINT` or `GEMINI_API_KEY` is omitted, the assistant automatically falls back to deterministic local bilingual responses without any errors.
