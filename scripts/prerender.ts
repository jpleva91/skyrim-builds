/**
 * Runs after `vite build`. The planner itself is a client-side app, which search engines index poorly,
 * so this writes plain HTML pages with the real content — one per premade build and one per perk tree —
 * plus a static fallback inside the app shell and a sitemap.
 */
import fs from 'node:fs'
import path from 'node:path'

import { PRESET_BUILDS, PRESETS } from '@/data/presets'
import { QUEST_BY_ID, ROUTE_BY_ID } from '@/data/quests'
import { RACE_BY_ID } from '@/data/races'
import { PERK_BY_ID, SKILL_BY_ID, SKILLS, type Skill } from '@/data/skills'
import { analyze } from '@/lib/analysis'
import { computeStats, perksUsed, TOTAL_PERKS } from '@/lib/engine'

const SITE = (process.env.SITE_URL ?? 'https://jpleva91.github.io/skyrim-builds/').replace(/\/?$/, '/')
const BASE = new URL(SITE).pathname
const DIST = path.resolve(import.meta.dirname, '../dist')
const APP = 'Skyrim Build Planner'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-')
const clip = (s: string, n = 155) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + '…')
const perkCount = (s: Skill) => s.perks.reduce((n, p) => n + p.ranks.length, 0)

const CSS = `
:root{color-scheme:dark;--bg:#0e131d;--card:#161c28;--fg:#ece8df;--muted:#9aa3b5;--gold:#e0bf7a;--line:#ffffff1c}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--gold)}header,main,footer{max-width:52rem;margin:0 auto;padding:0 1.25rem}
header{display:flex;justify-content:space-between;align-items:center;gap:1rem;padding-top:1rem;padding-bottom:1rem;border-bottom:1px solid var(--line)}
header a{text-decoration:none;font-family:Georgia,serif;letter-spacing:.12em;text-transform:uppercase;font-size:.9rem}
h1,h2,h3{font-family:Georgia,"Times New Roman",serif;font-weight:500;line-height:1.2;letter-spacing:.02em}
h1{font-size:2.1rem;margin:2rem 0 .5rem}h2{font-size:1.4rem;margin:2.5rem 0 .75rem;color:var(--gold)}h3{font-size:1.1rem;margin:1.5rem 0 .25rem}
.lede{font-size:1.15rem;color:var(--muted);margin:0 0 1rem}.crumbs{font-size:.85rem;color:var(--muted);margin-top:1.25rem}
.cta{display:inline-block;background:var(--gold);color:#241c08;font-weight:600;text-decoration:none;padding:.7rem 1.2rem;border-radius:.5rem;margin:.75rem 0}
dl{display:grid;grid-template-columns:auto 1fr;gap:.35rem 1.25rem;background:var(--card);border:1px solid var(--line);border-radius:.75rem;padding:1rem 1.25rem;margin:1rem 0}
dt{color:var(--muted)}dd{margin:0}ul,ol{padding-left:1.25rem}li{margin:.4rem 0}li small,td small{color:var(--muted);font-size:.9em}
table{width:100%;border-collapse:collapse;font-size:.95rem}th,td{text-align:left;padding:.55rem .6rem;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-weight:500}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(14rem,1fr));gap:.5rem;padding:0;list-style:none}
.grid a{display:block;background:var(--card);border:1px solid var(--line);border-radius:.6rem;padding:.7rem .9rem;text-decoration:none}
.grid small{display:block;color:var(--muted)}
footer{color:var(--muted);font-size:.85rem;padding-top:2rem;padding-bottom:3rem;margin-top:3rem;border-top:1px solid var(--line)}
@media(max-width:600px){h1{font-size:1.7rem}table.wide td:nth-child(3),table.wide th:nth-child(3){display:none}}
`.replace(/\n/g, '')

interface Page { path: string; title: string; description: string; body: string; crumbs: [string, string][]; ld?: object }

function render(p: Page): string {
  const url = SITE + p.path
  const crumbs = [[APP, ''] as [string, string], ...p.crumbs]
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + href })),
    },
    ...(p.ld ? [p.ld] : []),
  ]
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${url}">
<link rel="icon" type="image/svg+xml" href="${BASE}favicon.svg">
<meta name="theme-color" content="#0e131d">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${APP}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}og.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<style>${CSS}</style>
</head>
<body>
<header><a href="${BASE}">${APP}</a><a href="${BASE}builds/">Builds</a></header>
<main>
<p class="crumbs">${crumbs.map(([name, href], i) => (i === crumbs.length - 1 ? esc(name) : `<a href="${BASE}${href}">${esc(name)}</a>`)).join(' › ')}</p>
${p.body}
</main>
<footer>Unofficial fan-made planner for The Elder Scrolls V: Skyrim Special Edition (vanilla perk trees). Not affiliated with Bethesda Softworks.</footer>
</body>
</html>
`
}

const pages: Page[] = []

// ── One page per premade build ──
PRESETS.forEach((preset, i) => {
  const build = PRESET_BUILDS[i]
  const s = computeStats(build)
  const a = analyze(build)
  const route = ROUTE_BY_ID[preset.route]
  const skills = SKILLS.filter((k) => perksUsed(build, k.id) > 0).sort((x, y) => perksUsed(build, y.id) - perksUsed(build, x.id))
  const body = `
<h1>${esc(preset.name)} Build</h1>
<p class="lede">${esc(preset.tagline)} ${esc(preset.description)}</p>
<a class="cta" href="${BASE}?build=${preset.id}">Open this build in the planner</a>
<dl>
<dt>Type</dt><dd>${esc(a.kind)}</dd>
<dt>Race</dt><dd>${esc(RACE_BY_ID[preset.race].name)} — ${esc(RACE_BY_ID[preset.race].passive)}</dd>
<dt>Level</dt><dd>${s.level}, with ${s.perksUsed} perk points spent</dd>
<dt>Attributes</dt><dd>${s.health} Health · ${s.magicka} Magicka · ${s.stamina} Stamina</dd>
<dt>Main skills</dt><dd>${preset.focus.map((k) => `<a href="${BASE}skills/${slug(SKILL_BY_ID[k].name)}/">${SKILL_BY_ID[k].name}</a>`).join(', ')}</dd>
<dt>Gear</dt><dd>${esc(preset.gear)}</dd>
</dl>
${preset.stages ? `<h2>How to level it</h2><ol>${preset.stages.map((st) => `<li><strong>${esc(st.name)}</strong> <small>(levels ${esc(st.levels)})</small> — ${esc(st.plan)}</li>`).join('')}</ol>` : ''}
<h2>Perks at full strength</h2>
${skills.map((k) => `
<h3><a href="${BASE}skills/${slug(k.name)}/">${k.name}</a> <small>(${perksUsed(build, k.id)} perks, skill ${build.skills[k.id]})</small></h3>
<ul>${k.perks.filter((p) => build.perks[p.id]).map((p) => `<li><strong>${esc(p.name)}</strong>${p.ranks.length > 1 ? ` ${build.perks[p.id]}/${p.ranks.length}` : ''} <small>— ${esc(p.desc)}</small></li>`).join('')}</ul>`).join('')}
<h2>Quest order: ${esc(route.name)}</h2>
<p>${esc(route.summary)}</p>
<ol>${build.quests.map((q) => {
    const quest = QUEST_BY_ID[q.id]
    return quest
      ? `<li><strong>${esc(quest.name)}</strong> <small>(${esc(quest.line)}, ${esc(quest.where)}${quest.minLevel ? `, level ${quest.minLevel}+` : ''}) — ${esc(quest.why)}</small></li>`
      : `<li>${esc(q.label ?? '')}</li>`
  }).join('')}</ol>
${preset.notes ? `<h2>Tips for playing it</h2>${preset.notes.map((n) => `<h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>`).join('')}` : ''}
<a class="cta" href="${BASE}?build=${preset.id}">Tweak this build in the planner</a>
<h2>More Skyrim builds</h2>
<ul class="grid">${PRESETS.filter((o) => o.id !== preset.id).map((o) => `<li><a href="${BASE}builds/${o.id}/">${esc(o.name)}<small>${esc(o.tagline)}</small></a></li>`).join('')}</ul>`
  pages.push({
    path: `builds/${preset.id}/`,
    title: `${preset.name} Build: Perks, Level & Quest Order | ${APP}`,
    description: clip(`Skyrim ${preset.name} build: ${RACE_BY_ID[preset.race].name}, level ${s.level}, ${s.perksUsed} perks in ${preset.focus.slice(0, 3).map((k) => SKILL_BY_ID[k].name).join(', ')}. ${preset.description}`),
    crumbs: [['Builds', 'builds/'], [preset.name, `builds/${preset.id}/`]],
    ld: { '@context': 'https://schema.org', '@type': 'Article', headline: `${preset.name} Build for Skyrim`, description: preset.description, image: `${SITE}og.png`, about: { '@type': 'VideoGame', name: 'The Elder Scrolls V: Skyrim Special Edition' } },
    body,
  })
})

pages.push({
  path: 'builds/',
  title: `Skyrim Builds: ${PRESETS.length} Ready-Made Character Builds | ${APP}`,
  description: clip(`${PRESETS.length} Skyrim character builds with full perk lists, levels, attributes and quest orders: ${PRESETS.slice(0, 6).map((p) => p.name).join(', ')} and more.`),
  crumbs: [['Builds', 'builds/']],
  body: `
<h1>Skyrim Builds</h1>
<p class="lede">${PRESETS.length} ready-made characters for Skyrim Special Edition. Each lists every perk, the level it needs, attribute split and a quest order, and opens in the planner for you to change.</p>
<ul class="grid">${PRESETS.map((p, i) => `<li><a href="${BASE}builds/${p.id}/">${esc(p.name)}<small>${esc(RACE_BY_ID[p.race].name)} · level ${computeStats(PRESET_BUILDS[i]).level} · ${esc(p.tagline)}</small></a></li>`).join('')}</ul>
<h2>Perk trees</h2>
<ul class="grid">${SKILLS.map((s) => `<li><a href="${BASE}skills/${slug(s.name)}/">${s.name}<small>${perkCount(s)} perk points</small></a></li>`).join('')}</ul>`,
})

// ── One page per perk tree ──
for (const skill of SKILLS) {
  const users = PRESETS.filter((_, i) => perksUsed(PRESET_BUILDS[i], skill.id) > 0)
  pages.push({
    path: `skills/${slug(skill.name)}/`,
    title: `${skill.name} Perk Tree: All ${skill.perks.length} Perks & Requirements | ${APP}`,
    description: clip(`Every ${skill.name} perk in Skyrim with skill requirements and prerequisites: ${skill.perks.slice(0, 5).map((p) => p.name).join(', ')} and more. ${perkCount(skill)} perk points in total.`),
    crumbs: [['Perk trees', 'builds/'], [skill.name, `skills/${slug(skill.name)}/`]],
    ld: { '@context': 'https://schema.org', '@type': 'Article', headline: `${skill.name} Perk Tree in Skyrim`, description: skill.blurb, image: `${SITE}og.png`, about: { '@type': 'VideoGame', name: 'The Elder Scrolls V: Skyrim Special Edition' } },
    body: `
<h1>${skill.name} Perk Tree</h1>
<p class="lede">${esc(skill.blurb)} The ${skill.name} tree has ${skill.perks.length} perks costing ${perkCount(skill)} perk points to fill, out of ${TOTAL_PERKS} in the game.</p>
<a class="cta" href="${BASE}?skill=${skill.id}">Plan ${skill.name} perks in the planner</a>
<table class="wide">
<thead><tr><th>Perk</th><th>${skill.name} needed</th><th>Requires</th><th>Effect</th></tr></thead>
<tbody>${skill.perks.map((p) => `<tr><td><strong>${esc(p.name)}</strong>${p.ranks.length > 1 ? `<br><small>${p.ranks.length} ranks</small>` : ''}</td><td>${p.ranks.join(' / ')}</td><td>${p.requires.map((r) => esc(PERK_BY_ID[r].name)).join(' or ') || '—'}</td><td>${esc(p.desc)}</td></tr>`).join('')}</tbody>
</table>
${users.length ? `<h2>Builds that use ${skill.name}</h2><ul class="grid">${users.map((o) => `<li><a href="${BASE}builds/${o.id}/">${esc(o.name)}<small>${perksUsed(PRESET_BUILDS[PRESETS.indexOf(o)], skill.id)} ${skill.name} perks</small></a></li>`).join('')}</ul>` : ''}
<h2>Other perk trees</h2>
<ul class="grid">${SKILLS.filter((o) => o.id !== skill.id).map((o) => `<li><a href="${BASE}skills/${slug(o.name)}/">${o.name}<small>${perkCount(o)} perk points</small></a></li>`).join('')}</ul>`,
  })
}

for (const p of pages) {
  const file = path.join(DIST, p.path, 'index.html')
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, render(p))
}

// ── Static fallback inside the app shell: what crawlers and no-JS visitors see before the app starts ──
const shell = path.join(DIST, 'index.html')
const fallback = `<div id="root"><main style="max-width:48rem;margin:0 auto;padding:2rem 1.25rem;font-family:system-ui,sans-serif;line-height:1.6">
<h1>${APP}</h1>
<p>Plan a Skyrim Special Edition character before you play it: all 18 perk trees and ${TOTAL_PERKS} perk points, a level and attribute simulator, an advisor that names your build and suggests perks, a perk optimizer, quest orders, and builds you can save and share by link.</p>
<h2>Skyrim builds</h2>
<ul>${PRESETS.map((p) => `<li><a href="${BASE}builds/${p.id}/">${esc(p.name)} build</a> — ${esc(p.tagline)}</li>`).join('')}</ul>
<h2>Perk trees</h2>
<ul>${SKILLS.map((s) => `<li><a href="${BASE}skills/${slug(s.name)}/">${s.name} perk tree</a></li>`).join('')}</ul>
</main></div>`
const html = fs.readFileSync(shell, 'utf8')
if (!html.includes('<div id="root"></div>')) throw new Error('App shell has no empty #root to fill')
fs.writeFileSync(shell, html.replace('<div id="root"></div>', fallback))

const today = new Date().toISOString().slice(0, 10)
fs.writeFileSync(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...pages.map((p) => p.path)].map((p) => `  <url><loc>${SITE}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`,
)
console.log(`prerendered ${pages.length} pages + sitemap for ${SITE}`)
