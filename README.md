# Sotong 🦑

Daily Malaysian trivia. There are 7 prompts a day with 25 seconds each, and the rarest correct answer scores the most. Live at https://sotong-self.vercel.app

Static site with no build step. Open `index.html`, or run `npx serve .`. Deploy with `vercel deploy --prod`.

| File | What it does |
|---|---|
| `questions.js` | Question pool (96 prompts, ~8,200 answers, each with a 💎 gem `g`). Answer format is `"Display|alias|alias:pct"`. `c` is the category (variety cap), `f` is the "Tahukah anda?" fact, `strip` lists ignored prefix words. |
| `app.js` | Daily seeding (Malaysia time, max 2 per category), matching (aliases, typo tolerance, "Did you mean"), retry-until-timeout, scoring tiers, cinematic flow, practice mode, rank ladder, streaks, share. |
| `scene.js` | Pixel-art canvas: KL skyline, shophouses, kopitiam, mamak, candat boat; the dive view where your sotong swims up in jet pulses. |
| `sprites.js` | Original pixel sprites as text maps. |
| `sfx.js` | Synthesised WebAudio sound effects with a mute toggle. |
| `builder.html` | Question editor with JSON import/export and play-test. |
| `icons/`, `manifest.webmanifest`, `og.png` | App icons, install manifest, social preview card. |

## Question quality gate
`node tools/validate.js` checks every question: at least 20 answers, at least 5 of 6 tiers covered, a fact, a category, a gem (`g`) that exists in the list, and no alias shared by two answers.

## Answer sources
Answers are hand-curated (at the start of each list), plus enumerable sets merged from Wikipedia categories and list pages (rivers, islands, mountains, Bukit/Kuala places, parks, highways, birds, mammals, reptiles, films, singers, badminton players, clubs, radio/TV, languages, temples, universities). These are cleaned and spot-checked. Gems are picked only from the hand-curated part of each list.

## Rarity model (Krillion-style)
- **Starting estimates:** each answer's popularity blends my hand estimates with `wordfreq` familiarity (how often the words appear in English and Malay text), fitted to a smooth long-tail curve for each question.
- **Tiers:** an answer's tier depends on the share of players who gave a more common answer (cut-offs .24/.57/.78/.90/.96), so every list spreads across all six catch tiers.
- **Live data:** `api/*` (Vercel functions + Upstash Redis REST). Answer counts are frozen in a daily snapshot and blended with the estimates (worth 120 "virtual players"), so rarity gets more accurate as people play. `/api/finish` builds the real score histogram, and `/api/review?key=ADMIN_KEY&q=<qid>` lists frequent rejected guesses for manual curation.
- **Setup:** connect an Upstash Redis (or Vercel KV) store to the project in the Vercel dashboard. It sets `KV_REST_API_URL`/`KV_REST_API_TOKEN`. Optionally add `ADMIN_KEY`, then redeploy. With no store, the API returns `{enabled:false}` and the game uses the estimates.

Answer `pct` values in `questions.js` are the starting estimates. To get real rarity, log answers to a backend (e.g. Vercel + Upstash/Supabase) and compute the percentages from real players. That same backend would allow a global leaderboard.
