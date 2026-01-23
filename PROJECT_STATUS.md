# Meal Planner App - Project Status

## What We Built
A simple meal planning web app with:
- Magic link login (no passwords)
- Recipe library (just name + ingredients)
- Pantry tracking
- Meal plan generation
- Shopping list

## Accounts/Services Set Up

| Service | Purpose | Status |
|---------|---------|--------|
| **Supabase** | Database + Auth | Working (project ID: `dqjoyknbokjmsismmhiq`) |
| **Vercel** | Hosting | Working |
| **GitHub** | Code repo | Working |

### URLs
- **Live site**: https://meal-planner-alpha-rust.vercel.app
- **GitHub repo**: https://github.com/StonessC/meal-planner
- **Supabase dashboard**: https://supabase.com/dashboard/project/dqjoyknbokjmsismmhiq

## Files Location
- Code is at: `C:\Users\Owner\Documents\Meal Planner`
- Database schema is in: `supabase/migrations/001_initial_schema.sql`
- Environment variables template: `.env.example`
- Local env file (not in git): `.env`

## Environment Variables (configured in Vercel)
- `VITE_SUPABASE_URL` = `https://dqjoyknbokjmsismmhiq.supabase.co`
- `VITE_SUPABASE_ANON_KEY` = (the JWT token - stored in Vercel, don't commit to git)

## Current State (as of Jan 2025)
- App works and is live
- User account exists: cameronstoness@gmail.com
- Recipe form simplified to only: name + ingredients

## What's NOT Working Yet
- **AI Recipe Suggestions**: Requires deploying a Supabase Edge Function with OpenAI API key. Steps to finish:
  1. Install Supabase CLI: `npm install -g supabase`
  2. Login: `npx supabase login`
  3. Link project: `npx supabase link --project-ref dqjoyknbokjmsismmhiq`
  4. Add OpenAI key: `npx supabase secrets set OPENAI_API_KEY=sk-your-key`
  5. Deploy function: `npx supabase functions deploy generate-recipes`

## To Make Future Changes
1. Edit code in `C:\Users\Owner\Documents\Meal Planner`
2. Push to GitHub:
   ```powershell
   cd "C:\Users\Owner\Documents\Meal Planner"
   git add .
   git commit -m "your message here"
   git push
   ```
3. Vercel auto-redeploys (takes ~1-2 minutes)

## Tech Stack
- **Frontend**: React + Vite + Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Magic Links
- **Hosting**: Vercel (free tier)

## Troubleshooting Notes
- If the app shows a spinning loader forever, clear site data (F12 → Application → Storage → Clear site data)
- Database changes in Supabase are instant (no redeploy needed)
- Code changes require git push (Vercel redeploys automatically)
