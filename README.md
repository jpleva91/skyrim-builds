# Skyrim Build Planner

Plan a Skyrim Special Edition character: all 18 vanilla perk trees as constellations, a level and attribute
simulator, named saved builds, 12 premade builds and 9 quest orders.

Live: https://jpleva91.github.io/skyrim-builds/

## Advisor

- **What this build is**: names the archetype from the perks you have taken (Nightblade, Bound Archer, Paladin…), shows the
  Warrior / Mage / Thief split, and tracks how far a build has drifted from the premade it started as.
- **Suggestions**: perks that cannot work together (Mage Armor with armor perks, Block while dual wielding), synergies
  (Bound Bow with Archery, Quiet Casting with Sneak) and ranks your skill level already unlocks, each with a one-tap fix.
- **Optimizer**: pick a damage source, defense, extras and a level. Bonuses multiply, so each perk is scored by the log of
  its multiplier; an exact search per tree plus a knapsack across the 18 trees returns the best perk set for that model.
  Flat bonuses are exact, situational effects (stagger, detection, spell cost) are estimates in `src/lib/optimizer.ts`.

## Stack

TypeScript · React · Vite · Tailwind v4 · shadcn/ui (new-york) · Supabase Auth · GitHub Pages

## Develop

```sh
npm install
npm run dev     # http://localhost:5173/skyrim-builds/
npm test        # perk data, levelling maths, premade builds
npm run build
```

## How levelling is simulated

- Each skill-up grants character XP equal to the new skill level.
- Going from level L to L+1 costs `25 × (L + 3)` XP; every level gives one perk point and one +10 attribute choice.
- Making a skill Legendary resets it to 15, refunds its perks and keeps the XP, so the level keeps climbing.
- All 18 skills at 100 with no Legendary resets is level 81 (`src/lib/engine.test.ts` checks this).

## Sign-in (optional)

Without configuration the site saves builds in the browser and shares them through links.
To let people sign in and sync builds across devices:

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. In Supabase → Authentication → Providers, enable GitHub and/or Google.
   (For GitHub: create an OAuth app whose callback URL is `https://<project>.supabase.co/auth/v1/callback`.)
3. In Supabase → Authentication → URL Configuration, set the Site URL to
   `https://jpleva91.github.io/skyrim-builds/` and add `http://localhost:5173/skyrim-builds/` as a redirect URL.
4. In this repo → Settings → Secrets and variables → Actions → **Variables**, add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (and optionally `VITE_AUTH_PROVIDERS`, e.g. `github,google`).
5. Re-run the "Deploy to GitHub Pages" workflow.

Row-level security limits every account to its own rows; the anon key is safe to publish.

## Notes

Unofficial fan project. Not affiliated with Bethesda Softworks. Perk descriptions are paraphrased.
