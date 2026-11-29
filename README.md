# Skyrim Build Planner

Plan a Skyrim Special Edition character: all 18 vanilla perk trees as constellations, a level and attribute
simulator, named saved builds (kept in the browser, shareable by link), 13 premade builds and 10 quest orders.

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

TypeScript · React · Vite · Tailwind v4 · shadcn/ui (new-york) · GitHub Pages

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

## SEO

The planner is a client-side app, so `scripts/prerender.ts` runs after `vite build` and writes plain HTML that search
engines can read without running JavaScript:

- `/builds/<id>/` for each premade build (perks, level, attributes, quest order) and `/skills/<name>/` for each perk tree
- a `/builds/` hub, a static fallback inside the app shell, and `sitemap.xml`
- unique titles, descriptions, canonical URLs, Open Graph tags and JSON-LD (WebApplication, Article, BreadcrumbList)

Each static page links into the app with `?build=<id>` or `?skill=<id>`. Set `SITE_URL` at build time if the site moves
to a custom domain. After the first deploy, add the site to Google Search Console and submit
`https://jpleva91.github.io/skyrim-builds/sitemap.xml` (a `robots.txt` is only read at the root of a domain, so a
project site cannot use one to announce it).

## Notes

Unofficial fan project. Not affiliated with Bethesda Softworks. Perk descriptions are paraphrased.
