# Hudson Basketball

Post-game reports for HCIAL referees: voice notes organised by AI, an assigner dashboard, and a one-click league report.

- `npm install`, copy `.env.example` to `.env.local` and fill it in, then `npm run dev`.
- Routes: `/` home, `/hcial` referee form, `/hcial/notes` pre-game notes, `/assigners` dashboard (passcode), `/assigners/summary` league report. Referee pages never link to `/assigners`.
- Database: Supabase, tables `gr_*` (see `supabase/migrations`).
