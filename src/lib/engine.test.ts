import { describe, expect, it } from 'vitest'

import { PRESET_BUILDS, PRESETS, presetPerkCount } from '@/data/presets'
import { QUEST_BY_ID, ROUTES } from '@/data/quests'
import { PERK_BY_ID, SKILLS } from '@/data/skills'
import { analyze } from './analysis'
import { applyPlan, optimize, type Goal } from './optimizer'
import {
  addPerkRank, computeStats, levelFromXp, makeLegendary, newBuild, parseBuild, perksUsed, removePerkRank,
  setSkill, startingSkills, TOTAL_PERKS, xpForLevel,
} from './engine'

const counts: Record<string, number> = {
  alchemy: 15, alteration: 14, archery: 16, block: 13, conjuration: 16, destruction: 17, enchanting: 13, heavyArmor: 12,
  illusion: 13, lightArmor: 10, lockpicking: 11, oneHanded: 21, pickpocket: 12, restoration: 13, smithing: 10, sneak: 13,
  speech: 13, twoHanded: 19,
}

describe('perk data', () => {
  it('has 18 trees and 251 perk points with the known per-tree totals', () => {
    expect(SKILLS).toHaveLength(18)
    expect(TOTAL_PERKS).toBe(251)
    for (const s of SKILLS) expect([s.id, s.perks.reduce((n, p) => n + p.ranks.length, 0)]).toEqual([s.id, counts[s.id]])
  })
  it('has one root per tree, valid prerequisites and rising requirements', () => {
    for (const s of SKILLS) {
      expect(s.perks.filter((p) => p.requires.length === 0)).toHaveLength(1)
      for (const p of s.perks) {
        for (const r of p.requires) {
          expect(PERK_BY_ID[r], `${p.id} requires ${r}`).toBeDefined()
          expect(PERK_BY_ID[r].ranks[0]).toBeLessThanOrEqual(p.ranks[0])
        }
        expect([...p.ranks].sort((a, b) => a - b)).toEqual(p.ranks)
      }
    }
  })
})

describe('levelling', () => {
  it('matches the game XP curve', () => {
    expect(xpForLevel(1)).toBe(0)
    expect(xpForLevel(2)).toBe(100)
    expect(xpForLevel(3)).toBe(225)
    expect(levelFromXp(99)).toBe(1)
    expect(levelFromXp(100)).toBe(2)
  })
  it('reaches level 81 with every skill at 100', () => {
    let b = newBuild('nord')
    for (const s of SKILLS) b = setSkill(b, s.id, 100)
    expect(computeStats(b).level).toBe(81)
  })
  it('gives each race one +10 and five +5 skills', () => {
    const s = Object.values(startingSkills('orc'))
    expect(s.filter((v) => v === 25)).toHaveLength(1)
    expect(s.filter((v) => v === 20)).toHaveLength(5)
  })
  it('keeps XP when a skill goes Legendary and refunds its perks', () => {
    let b = setSkill(newBuild('nord'), 'smithing', 100)
    b = addPerkRank(b, 'smithing.dragon')
    const before = computeStats(b)
    b = makeLegendary(b, 'smithing')
    expect(b.skills.smithing).toBe(15)
    expect(perksUsed(b)).toBe(0)
    expect(computeStats(b).xp).toBe(before.xp)
  })
})

describe('perk rules', () => {
  it('takes the cheapest prerequisite chain and raises the skill', () => {
    const b = addPerkRank(newBuild('nord'), 'smithing.dragon')
    // steel → elven → advanced → glass → dragon beats the five-perk heavy side
    expect(perksUsed(b)).toBe(5)
    expect(b.skills.smithing).toBe(100)
  })
  it('cascades removals and skill drops', () => {
    let b = addPerkRank(newBuild('nord'), 'archery.bullseye')
    b = removePerkRank(b, 'archery.overdraw')
    expect(perksUsed(b)).toBe(0)
    b = addPerkRank(newBuild('nord'), 'archery.quickShot')
    b = { ...b, legendary: {} }
    b = setSkill(b, 'archery', 40)
    expect(b.perks['archery.quickShot']).toBeUndefined()
    expect(b.perks['archery.eagleEye']).toBe(1)
  })
  it('rejects junk and repairs invalid saved builds', () => {
    expect(parseBuild(null)).toBeNull()
    expect(parseBuild({ name: 'x', race: 'elf' })).toBeNull()
    const b = parseBuild({ name: 'x', race: 'nord', perks: { 'smithing.dragon': 1, 'nope.nope': 3 }, skills: { smithing: 999 } })
    expect(b?.perks).toEqual({})
    expect(b?.skills.smithing).toBe(100)
  })
})

describe('presets and routes', () => {
  it('every preset is legal and affordable at its level', () => {
    PRESETS.forEach((p, i) => {
      const b = PRESET_BUILDS[i]
      const s = computeStats(b)
      expect([p.id, perksUsed(b)]).toEqual([p.id, presetPerkCount(p)])
      expect(s.perksLeft, p.id).toBeGreaterThanOrEqual(0)
      expect(s.attributesUsed, p.id).toBe(s.attributePoints)
      expect(parseBuild(JSON.parse(JSON.stringify(b)))?.perks).toEqual(b.perks)
      expect(b.quests.length).toBeGreaterThan(5)
      expect(b.quests.filter((q) => q.done)).toHaveLength(p.questsDone ?? 0)
    })
  })
  it('routes only reference real quests', () => {
    for (const r of ROUTES) for (const s of r.steps) if (!s.startsWith('!')) expect(QUEST_BY_ID[s], `${r.id}: ${s}`).toBeDefined()
  })
})

describe('analysis', () => {
  const perks = (b: ReturnType<typeof newBuild>, ...ids: string[]) => ids.reduce((acc, id) => addPerkRank(acc, id), b)

  it('names every premade build sensibly and finds no conflicts in them', () => {
    const titles = PRESET_BUILDS.map((b) => analyze(b).title)
    expect(titles).toEqual([
      'Stealth Archer', 'Sword & Board', 'Berserker', 'Destruction Mage', 'Necromancer', 'Nightblade',
      'Spellsword', 'Dual Wielder', 'Crafter', 'Thief', 'Paladin', 'Brawler', 'Nightblade', 'Nightblade',
    ])
    for (const b of PRESET_BUILDS) expect(analyze(b).suggestions.filter((s) => s.kind === 'conflict'), b.name).toEqual([])
  })

  it('follows a conjurer drifting into illusion, sneak and a bound bow', () => {
    const necro = { ...PRESET_BUILDS[4], id: 'x' }
    expect(analyze(necro).kind).toBe('Pure Mage')
    // Illusion + sneak arrive: the build is now a Nightblade hybrid, and the drift is reported.
    let b = perks(necro, 'illusion.rage', 'sneak.silence', 'sneak.backstab', 'destruction.flames')
    let a = analyze(b)
    expect(a.title).toBe('Nightblade')
    expect(a.kind).toBe('Mage with a thief streak')
    expect(a.drift?.from).toBe('Necromancer')
    expect(a.drift?.changes.find((c) => c.id === 'sneak')?.delta).toBe(6)
    // Picks up a bow while relying on Mage Armor → the planner proposes the Bound Bow.
    b = perks(b, 'archery.overdraw')
    a = analyze(b)
    const bound = a.suggestions.find((s) => s.id === 'mystic-binding')
    expect(bound?.action).toBeDefined()
    b = bound!.action!.apply(b)
    a = analyze(b)
    expect(a.title).toBe('Nightblade')
    expect(analyze(perks(newBuild('breton'), 'conjuration.mysticBinding', 'archery.quickShot')).title).toBe('Bound Archer')
    expect(a.suggestions.map((s) => s.id)).toEqual(expect.arrayContaining(['deadly-aim', 'soul-stealer']))
    expect(a.suggestions.find((s) => s.id === 'mystic-binding')).toBeUndefined()
  })

  it('flags perks that cannot work together and offers the refund', () => {
    let b = perks(newBuild('nord'), 'alteration.mageArmor', 'lightArmor.customFit', 'oneHanded.dualFlurry', 'block.deflect', 'oneHanded.bladesman', 'oneHanded.boneBreaker')
    const ids = analyze(b).suggestions.filter((s) => s.kind === 'conflict').map((s) => s.id)
    expect(ids).toEqual(expect.arrayContaining(['magearmor-lightArmor', 'dual-block', 'split-oneHanded']))
    b = analyze(b).suggestions.find((s) => s.id === 'magearmor-lightArmor')!.action!.apply(b)
    expect(perksUsed(b, 'lightArmor')).toBe(0)
    expect(analyze(newBuild('nord')).title).toBe('Blank slate')
  })
})

describe('optimizer', () => {
  const goal: Goal = { source: 'boundBow', defense: 'mageArmor', stealth: true, illusion: true, shield: false, healing: false, crafting: false, priority: 'balanced', level: 40 }

  it('returns a legal build within budget that the analyzer recognises', () => {
    const plan = optimize(goal)
    expect(plan.used).toBeLessThanOrEqual(39)
    const b = applyPlan(newBuild('breton'), plan)
    expect(b.perks).toEqual(plan.perks) // nothing was added or dropped: every prerequisite was already in the plan
    expect(computeStats(b).perksLeft).toBeGreaterThanOrEqual(0)
    expect(plan.perks['conjuration.mysticBinding']).toBe(1)
    expect(plan.perks['archery.overdraw']).toBe(5)
    expect(plan.perks['sneak.deadlyAim']).toBe(1)
    expect(analyze(b).suggestions.filter((s) => s.kind === 'conflict')).toEqual([])
    expect(Object.keys(plan.perks).some((id) => id.startsWith('heavyArmor') || id.startsWith('lightArmor'))).toBe(false)
  })

  it('never does worse with a bigger budget, and never beats brute force on a small one', () => {
    let last = 0
    for (const level of [2, 5, 10, 20, 40, 81]) {
      const p = optimize({ ...goal, level })
      const score = Math.log(p.offense) + Math.log(p.defense)
      expect(score).toBeGreaterThanOrEqual(last - 1e-9)
      last = score
    }
    // With 3 points and offense only, the best possible is Overdraw 1 + Novice Conjuration + Mystic Binding (×1.2 × 1.33).
    const tiny = optimize({ ...goal, stealth: false, illusion: false, priority: 'offense', level: 4 })
    expect(tiny.offense).toBeCloseTo(1.2 * (24 / 18), 5)
  })

  it('runs fast enough to recompute on every change', () => {
    const t = performance.now()
    optimize({ source: 'dualWield', defense: 'heavy', stealth: true, illusion: true, shield: false, healing: true, crafting: true, priority: 'balanced', level: 81 })
    expect(performance.now() - t).toBeLessThan(1500)
  })
})
