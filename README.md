# EcoAudit MMU — Vercel + Supabase + Gemini VLM Deployment

## 1. Setup Supabase
1. Create a free project at supabase.com.
2. Open **SQL Editor** and run `supabase_schema.sql`.
3. Copy **Project URL** (`SUPABASE_URL`) and **anon public key** (`SUPABASE_ANON_KEY`) from **Project Settings -> API**.

## 2. Setup Vercel Environment Variables
1. Push this folder to GitHub and import into **Vercel** (Framework Preset: **Other**).
2. Go to **Settings -> Environment Variables** and add:
   - `GEMINI_API_KEY` (from Google AI Studio)
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
3. Deploy! Your API key stays 100% hidden inside `/api/classify.js`.
