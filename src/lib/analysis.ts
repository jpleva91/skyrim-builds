import { PRESET_BUILDS } from '@/data/presets'
import { PERK_BY_ID, SKILL_BY_ID, SKILLS, type SkillGroup, type SkillId } from '@/data/skills'
import { addPerkRank, computeStats, perksUsed, perkState, rankOf, startingSkills, type Build } from './engine'

export type SuggestionKind = 'conflict' | 'synergy' | 'next' | 'tip'

export interface Suggestion {
  id: string
  kind: SuggestionKind
  title: string
  body: string
  action?: { label: string; apply: (b: Build) => Build }
}

export interface Analysis {
  /** e.g. "Nightblade" */
  title: string
  /** A second identity the build also carries, e.g. "Bound Archer". */
  secondary?: string
  /** e.g. "Mage–Thief hybrid" */
  kind: string
  shares: Record<SkillGroup, number>
  topSkills: { id: SkillId; perks: number }[]
  /** Perk movement per skill since the premade this build started from. */
  drift?: { from: string; changes: { id: SkillId; delta: number }[] }
  suggestions: Suggestion[]
}

const GROUP_NAME: Record<SkillGroup, string> = { warrior: 'Warrior', mage: 'Mage', thief: 'Thief' }
const HYBRID: Record<string, string> = {
  'mage+warrior': 'Warrior–Mage hybrid',
  'mage+thief': 'Mage–Thief hybrid',
  'thief+warrior': 'Warrior–Thief hybrid',
}

const refund = (skill: SkillId) => (b: Build): Build => ({
  ...b,
  perks: Object.fromEntries(Object.entries(b.perks).filter(([id]) => PERK_BY_ID[id].skill !== skill)),
})
const take = (id: string) => (b: Build) => addPerkRank(b, id)
const takeAction = (id: string) => ({ label: `Take ${PERK_BY_ID[id].name}`, apply: take(id) })
const refundAction = (skill: SkillId, n: number) => ({ label: `Refund ${SKILL_BY_ID[skill].name} (${n})`, apply: refund(skill) })

export function analyze(build: Build): Analysis {
  const n = (s: SkillId) => perksUsed(build, s)
  const has = (id: string) => rankOf(build, id) > 0
  const name = (s: SkillId) => SKILL_BY_ID[s].name
  const total = perksUsed(build)
  const start = startingSkills(build.race)

  // ── Warrior / Mage / Thief split ──
  // Perks decide the split; before any perk is taken, trained skill levels stand in.
  const score = (s: SkillId) => (total > 0 ? n(s) : Math.max(0, build.skills[s] - start[s]) + (build.legendary[s] ?? 0) * 85)
  const raw: Record<SkillGroup, number> = { warrior: 0, mage: 0, thief: 0 }
  for (const s of SKILLS) raw[s.group] += score(s.id)
  const sum = raw.warrior + raw.mage + raw.thief
  const shares = sum > 0
    ? { warrior: raw.warrior / sum, mage: raw.mage / sum, thief: raw.thief / sum }
    : { warrior: 0, mage: 0, thief: 0 }
  const ranked = (Object.keys(shares) as SkillGroup[]).sort((a, b) => shares[b] - shares[a])
  let kind: string
  if (sum === 0) kind = 'No direction yet'
  else if (shares[ranked[0]] >= 0.88) kind = `Pure ${GROUP_NAME[ranked[0]]}`
  else if (shares[ranked[2]] >= 0.22) kind = 'Three-way hybrid'
  else if (shares[ranked[1]] >= 0.25) kind = HYBRID[[ranked[0], ranked[1]].sort().join('+')]
  else kind = `${GROUP_NAME[ranked[0]]} with a ${GROUP_NAME[ranked[1]].toLowerCase()} streak`

  const topSkills = SKILLS.map((s) => ({ id: s.id, perks: n(s.id) }))
    .filter((x) => x.perks > 0)
    .sort((a, b) => b.perks - a.perks)

  // ── Named archetypes: every identity the perks support, heaviest first ──
  const crafting = n('smithing') + n('enchanting') + n('alchemy')
  const melee = n('oneHanded') + n('twoHanded')
  const armor = n('lightArmor') + n('heavyArmor')
  const bound = ['mysticBinding', 'soulStealer', 'oblivionBinding'].filter((p) => has(`conjuration.${p}`)).length
  const candidates: { title: string; skills: SkillId[]; when: boolean; weight?: number }[] = [
    { title: 'Bound Archer', skills: ['conjuration', 'archery'], when: has('conjuration.mysticBinding') && n('archery') >= 1, weight: n('archery') + bound },
    { title: 'Stealth Archer', skills: ['archery', 'sneak'], when: n('archery') >= 3 && n('sneak') >= 3 && !has('conjuration.mysticBinding') },
    { title: 'Nightblade', skills: ['illusion', 'sneak'], when: n('illusion') >= 3 && n('sneak') >= 3 },
    { title: 'Assassin', skills: ['sneak', 'oneHanded'], when: n('sneak') >= 4 && n('oneHanded') >= 3 && n('illusion') < 3 },
    { title: 'Paladin', skills: ['restoration', 'heavyArmor', 'oneHanded', 'twoHanded'], when: n('restoration') >= 4 && n('heavyArmor') >= 3 && melee >= 3 },
    { title: 'Battlemage', skills: ['destruction', 'conjuration', 'heavyArmor'], when: n('destruction') + n('conjuration') >= 4 && n('heavyArmor') >= 3 },
    { title: 'Spellsword', skills: ['destruction', 'oneHanded'], when: n('destruction') >= 3 && n('oneHanded') >= 3 },
    { title: 'Necromancer', skills: ['conjuration'], when: has('conjuration.necromancy') && n('conjuration') >= 4 },
    { title: 'Summoner', skills: ['conjuration'], when: has('conjuration.atromancy') && !has('conjuration.necromancy') && n('conjuration') >= 4 },
    { title: 'Conjurer', skills: ['conjuration'], when: n('conjuration') >= 4 && !has('conjuration.necromancy') && !has('conjuration.atromancy') && !has('conjuration.mysticBinding') },
    { title: 'Destruction Mage', skills: ['destruction'], when: n('destruction') >= 6 },
    { title: 'Illusionist', skills: ['illusion'], when: n('illusion') >= 6 && n('sneak') < 3 },
    { title: 'Healer', skills: ['restoration'], when: n('restoration') >= 6 && n('heavyArmor') < 3 },
    { title: 'Sword & Board', skills: ['oneHanded', 'block'], when: n('oneHanded') >= 3 && n('block') >= 3 },
    { title: 'Dual Wielder', skills: ['oneHanded'], when: has('oneHanded.dualFlurry') && n('block') < 3 },
    { title: 'Berserker', skills: ['twoHanded'], when: n('twoHanded') >= 4 },
    { title: 'Duelist', skills: ['oneHanded'], when: n('oneHanded') >= 5 && !has('oneHanded.dualFlurry') && n('block') < 3 && n('destruction') < 3 && n('sneak') < 4 },
    { title: 'Ranger', skills: ['archery'], when: n('archery') >= 5 && n('sneak') < 3 && !has('conjuration.mysticBinding') },
    { title: 'Brawler', skills: ['heavyArmor'], when: has('heavyArmor.fists') && melee === 0 && n('archery') === 0 && n('destruction') + n('conjuration') === 0 },
    { title: 'Thief', skills: ['lockpicking', 'pickpocket'], when: n('lockpicking') + n('pickpocket') >= 6 },
    { title: 'Merchant', skills: ['speech'], when: n('speech') >= 6 },
    { title: 'Crafter', skills: ['smithing', 'enchanting', 'alchemy'], when: crafting >= 10 && crafting >= total * 0.5 },
  ]
  const fits = candidates
    .filter((c) => c.when)
    .map((c) => ({ ...c, weight: c.weight ?? c.skills.reduce((w, s) => w + n(s), 0) }))
    .sort((a, b) => b.weight - a.weight)
  let title: string
  let secondary: string | undefined
  if (total === 0) title = 'Blank slate'
  else if (fits.length === 0) title = topSkills.length ? `${name(topSkills[0].id)} specialist` : 'Blank slate'
  else {
    title = fits[0].title
    // A second identity counts when it rests on different skills and carries real weight.
    const other = fits.find((c) => c !== fits[0] && !c.skills.every((s) => fits[0].skills.includes(s)) && c.weight >= fits[0].weight * 0.5)
    secondary = other?.title
  }

  // ── Drift from the premade it started as ──
  let drift: Analysis['drift']
  const origin = build.preset ? PRESET_BUILDS.find((p) => p.preset === build.preset) : undefined
  if (origin) {
    const changes = SKILLS.map((s) => ({ id: s.id, delta: n(s.id) - perksUsed(origin, s.id) }))
      .filter((c) => c.delta !== 0)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    if (changes.length) drift = { from: origin.name, changes }
  }

  // ── Suggestions ──
  const out: Suggestion[] = []
  const add = (s: Suggestion) => {
    if (!out.some((x) => x.title === s.title)) out.push(s)
  }

  // Conflicts: perks that cannot work together.
  if (has('alteration.mageArmor')) {
    for (const a of ['lightArmor', 'heavyArmor'] as const) {
      if (n(a) > 0) add({ id: `magearmor-${a}`, kind: 'conflict', title: `Mage Armor and ${name(a)} cancel out`, body: `Mage Armor only boosts flesh spells while you wear no armor at all, so your ${n(a)} ${name(a)} perk${n(a) > 1 ? 's' : ''} and it can never be active together.`, action: refundAction(a, n(a)) })
    }
  }
  if (n('lightArmor') > 0 && n('heavyArmor') > 0) {
    const smaller: SkillId = n('lightArmor') <= n('heavyArmor') ? 'lightArmor' : 'heavyArmor'
    add({ id: 'two-armors', kind: 'conflict', title: 'Perks in both armor skills', body: 'Set bonuses need a full set of one type, so only one of these trees pays off at a time.', action: refundAction(smaller, n(smaller)) })
  }
  if (has('oneHanded.dualFlurry') && n('block') > 0) {
    add({ id: 'dual-block', kind: 'conflict', title: 'Dual wielding cannot block', body: `With a weapon in each hand there is no block, so your ${n('block')} Block perks sit idle whenever you dual wield.`, action: n('block') <= rankOf(build, 'oneHanded.dualFlurry') + rankOf(build, 'oneHanded.dualSavagery') ? refundAction('block', n('block')) : undefined })
  }
  const shieldOnly = ['block.deflect', 'block.elemental', 'block.runner', 'block.charge'].filter(has)
  if (n('twoHanded') >= 3 && n('oneHanded') === 0 && shieldOnly.length) {
    add({ id: 'twohanded-shield', kind: 'conflict', title: 'Shield perks without a shield', body: `${shieldOnly.map((p) => PERK_BY_ID[p].name).join(', ')} only work with a shield raised. A two-handed weapon can block, but gets none of them.` })
  }
  for (const [skill, types, label] of [
    ['oneHanded', ['hackSlash', 'boneBreaker', 'bladesman'], ['war axes', 'maces', 'swords']],
    ['twoHanded', ['limbsplitter', 'deepWounds', 'skullcrusher'], ['battleaxes', 'greatswords', 'warhammers']],
  ] as const) {
    const taken = types.map((t, i) => ({ id: `${skill}.${t}`, label: label[i] })).filter((t) => has(t.id))
    if (taken.length > 1) {
      add({ id: `split-${skill}`, kind: 'conflict', title: `${name(skill)} perks split across weapon types`, body: `You have perks for ${taken.map((t) => t.label).join(' and ')}. Only the one in your hands applies, so pick a favorite and move the rest.` })
    }
  }
  if (has('destruction.impact') && melee + n('block') >= 3) {
    add({ id: 'impact-melee', kind: 'tip', title: 'Impact needs both hands free', body: 'Impact only staggers on dual-cast spells, so it does nothing while a weapon or shield is in the other hand.' })
  }

  // Bound weapons — the mage-friendly way into a weapon skill.
  const wantsBow = n('archery') >= 1
  if (has('conjuration.mysticBinding')) {
    if (wantsBow) {
      if (!has('conjuration.soulStealer')) add({ id: 'soul-stealer', kind: 'next', title: 'Soul Stealer', body: 'Every Bound Bow kill fills a soul gem, which keeps enchanted gear and Enchanting training fed for free.', action: takeAction('conjuration.soulStealer') })
    } else if (melee === 0) {
      add({ id: 'bound-needs-weapon-skill', kind: 'next', title: 'Bound weapons use weapon perks', body: 'The Bound Bow scales with Archery, the Bound Sword with One-Handed and the Bound Battleaxe with Two-Handed. Overdraw is the biggest single boost to a Bound Bow.', action: takeAction('archery.overdraw') })
    }
  } else if (n('conjuration') >= 1 && (wantsBow || has('alteration.mageArmor'))) {
    add({ id: 'mystic-binding', kind: 'synergy', title: wantsBow ? 'Swap the bow for a Bound Bow' : 'A Bound Bow fits Mage Armor', body: 'It weighs nothing, needs no Smithing, comes with its own arrows and, with Mystic Binding, hits like a Daedric bow. Archery perks apply to it in full.', action: takeAction('conjuration.mysticBinding') })
  }
  if (has('conjuration.mysticBinding') && n('sneak') >= 1 && !has('illusion.quiet') && n('illusion') >= 1) {
    add({ id: 'quiet-bound', kind: 'synergy', title: 'Quiet Casting for stealth summons', body: 'Conjuring a bound weapon is loud enough to alert enemies. Quiet Casting silences it, along with every other spell you cast.', action: takeAction('illusion.quiet') })
  } else if (n('illusion') >= 2 && n('sneak') >= 2 && !has('illusion.quiet')) {
    add({ id: 'quiet', kind: 'synergy', title: 'Quiet Casting', body: 'Spells make noise that breaks stealth. This makes every school silent, so you can Frenzy, Muffle or go Invisible while hidden.', action: takeAction('illusion.quiet') })
  }
  if (n('sneak') >= 1 && n('archery') >= 1 && !has('sneak.deadlyAim')) {
    add({ id: 'deadly-aim', kind: 'synergy', title: 'Deadly Aim', body: `Triples bow sneak attacks${has('conjuration.mysticBinding') ? ', Bound Bow included' : ''}. The cheapest damage multiplier a hidden archer can buy.`, action: takeAction('sneak.deadlyAim') })
  }
  if (n('sneak') >= 3 && n('oneHanded') >= 3 && has('sneak.backstab') && !has('sneak.assassin')) {
    add({ id: 'assassins-blade', kind: 'synergy', title: "Assassin's Blade", body: 'Dagger sneak attacks jump from six to fifteen times damage.', action: takeAction('sneak.assassin') })
  }

  // Casters.
  const schools = n('destruction') + n('conjuration') + n('illusion') + n('alteration') + n('restoration')
  if (has('alteration.mageArmor') && !has('alteration.magicResist')) {
    add({ id: 'magic-resist', kind: 'next', title: 'Magic Resistance', body: 'Flesh spells stop weapons, not spells. Up to 30% magic resistance covers the gap for an unarmored build.', action: takeAction('alteration.magicResist') })
  }
  if (schools >= 8 && armor === 0 && !has('alteration.mageArmor') && n('alteration') >= 1) {
    add({ id: 'mage-armor', kind: 'next', title: 'Mage Armor', body: 'You have no armor perks, so flesh spells are your only armor rating. Each rank makes them far stronger while unarmored.', action: takeAction('alteration.mageArmor') })
  }
  if (schools >= 8 && !has('restoration.recovery')) {
    add({ id: 'recovery', kind: 'next', title: 'Recovery', body: 'A build that leans on spells runs dry mid-fight. Recovery speeds magicka regeneration by up to 50%.', action: takeAction('restoration.recovery') })
  }
  if (n('destruction') >= 4 && !has('destruction.impact') && melee + n('block') === 0) {
    add({ id: 'impact', kind: 'next', title: 'Impact', body: 'Dual-cast Destruction spells stagger almost anything, which turns hard fights into stun-locks.', action: takeAction('destruction.impact') })
  }
  for (const school of ['destruction', 'conjuration', 'illusion', 'restoration', 'alteration'] as const) {
    if (n(school) < 3) continue
    const tier = (['apprentice', 'adept', 'expert', 'master'] as const).find((t) => {
      const p = PERK_BY_ID[`${school}.${t}`]
      return !has(p.id) && build.skills[school] >= p.ranks[0]
    })
    if (tier) {
      const p = PERK_BY_ID[`${school}.${tier}`]
      add({ id: `tier-${school}`, kind: 'next', title: p.name, body: `${name(school)} is already ${build.skills[school]}, so ${tier}-level spells could cost half as much.`, action: takeAction(p.id) })
    }
  }

  // Smithing branch that does not match the armor worn.
  const heavySide = ['dwarven', 'orcish', 'ebony', 'daedric'].some((p) => has(`smithing.${p}`))
  const lightSide = ['elven', 'glass'].some((p) => has(`smithing.${p}`))
  if (!has('smithing.dragon')) {
    if (n('lightArmor') >= 3 && n('heavyArmor') === 0 && heavySide && !lightSide) add({ id: 'smith-light', kind: 'tip', title: 'Smithing is on the heavy side', body: 'Dwarven through Daedric make heavy armor. Elven and Glass are the light-armor branch (the weapons work either way).' })
    if (n('heavyArmor') >= 3 && n('lightArmor') === 0 && lightSide && !heavySide) add({ id: 'smith-heavy', kind: 'tip', title: 'Smithing is on the light side', body: 'Elven and Glass make light armor. Dwarven through Daedric is the heavy-armor branch.' })
  }

  // Cheap wins: ranks and capstones the current skill level already allows.
  for (const s of SKILLS) {
    if (n(s.id) === 0) continue
    const root = s.perks[0]
    const r = rankOf(build, root.id)
    const open = root.ranks.filter((req, i) => i >= r && req <= build.skills[s.id]).length
    if (root.ranks.length > 1 && r > 0 && open > 0) {
      add({ id: `ranks-${s.id}`, kind: 'next', title: `${root.name} ${r + 1}${open > 1 ? `–${r + open}` : ''}`, body: `${s.name} is ${build.skills[s.id]}, so ${open === 1 ? 'the next rank is' : `${open} more ranks are`} already unlocked. ${root.desc}`, action: takeAction(root.id) })
    }
    if (n(s.id) >= 4) {
      const cap = s.perks.find((p) => p.ranks[0] >= 90 && perkState(build, p) === 'available' && s.perks.every((o) => !o.requires.includes(p.id)))
      if (cap) add({ id: `cap-${cap.id}`, kind: 'next', title: cap.name, body: `Within reach right now. ${cap.desc}`, action: takeAction(cap.id) })
    }
  }

  // Dabbling: a couple of perks in a combat tree the rest of the build has moved past.
  if (total >= 15) {
    for (const s of ['oneHanded', 'twoHanded', 'archery', 'block', 'heavyArmor', 'lightArmor', 'destruction', 'conjuration'] as const) {
      const c = n(s)
      if (s === 'archery' && n('conjuration') >= 1) continue // a bow is one perk away from a Bound Bow build
      if (c >= 1 && c <= 2 && !out.some((x) => x.action?.label.startsWith(`Refund ${name(s)}`))) {
        add({ id: `dabble-${s}`, kind: 'tip', title: `Only ${c} perk${c > 1 ? 's' : ''} in ${name(s)}`, body: 'Too few to change how the build plays. Commit to the tree or put the points where the build is heading.', action: refundAction(s, c) })
      }
    }
  }

  // Attributes that pull against the perks.
  const st = computeStats(build)
  if (st.level >= 10) {
    const a = build.attributes
    if (shares.mage >= 0.55 && a.magicka === 0) add({ id: 'attr-magicka', kind: 'tip', title: 'No level-ups in Magicka', body: 'Most of this build is spellcasting. Unless enchantments already make your spells free, a few Magicka levels will stretch every fight.' })
    if (shares.mage < 0.2 && a.magicka > a.health) add({ id: 'attr-health', kind: 'tip', title: 'Magicka outweighs Health', body: 'Very little of this build casts spells. Those level-ups would do more as Health or Stamina.' })
  }

  const order: Record<SuggestionKind, number> = { conflict: 0, synergy: 1, next: 2, tip: 3 }
  out.sort((x, y) => order[x.kind] - order[y.kind])
  return { title, secondary, kind, shares, topSkills, drift, suggestions: out }
}
