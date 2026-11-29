import { PERK_BY_ID, SKILLS, type Perk, type SkillId } from '@/data/skills'
import { addPerkRank, trainToAffordPerks, type Build } from './engine'

export type DamageSource = 'bow' | 'boundBow' | 'oneHanded' | 'dualWield' | 'twoHanded' | 'dagger' | 'destruction' | 'summons'
export type Defense = 'heavy' | 'light' | 'mageArmor' | 'none'
export type Priority = 'offense' | 'balanced' | 'defense'

export interface Goal {
  source: DamageSource
  defense: Defense
  stealth: boolean
  illusion: boolean
  shield: boolean
  healing: boolean
  crafting: boolean
  priority: Priority
  /** Character level to plan for; the budget is level − 1 perk points. */
  level: number
}

export const SOURCES: { id: DamageSource; name: string }[] = [
  { id: 'bow', name: 'Bow' },
  { id: 'boundBow', name: 'Bound Bow' },
  { id: 'oneHanded', name: 'One-handed weapon' },
  { id: 'dualWield', name: 'Dual wield' },
  { id: 'twoHanded', name: 'Two-handed weapon' },
  { id: 'dagger', name: 'Dagger sneak attacks' },
  { id: 'destruction', name: 'Destruction spells' },
  { id: 'summons', name: 'Summoned allies' },
]
export const DEFENSES: { id: Defense; name: string }[] = [
  { id: 'heavy', name: 'Heavy armor' },
  { id: 'light', name: 'Light armor' },
  { id: 'mageArmor', name: 'Mage Armor (no armor)' },
  { id: 'none', name: 'None — avoid being hit' },
]

/** Multipliers one perk rank applies to the two things the model tracks. 1 = no effect. */
interface Gain { off?: number; def?: number }
type Table = Record<string, Gain[]>

/** +20% per rank is additive in game, so each rank is worth a little less than the last: (1+.2k)/(1+.2(k−1)). */
const additive = (ranks: number, step = 0.2): number[] => Array.from({ length: ranks }, (_, i) => (1 + step * (i + 1)) / (1 + step * i))
const off = (...m: number[]): Gain[] => m.map((x) => ({ off: x }))
const def = (...m: number[]): Gain[] => m.map((x) => ({ def: x }))
const both = (o: number, d: number): Gain[] => [{ off: o, def: d }]
const armorRanks = def(1.1, 1.09, 1.08, 1.07, 1.06)

/**
 * The scoring model. Flat damage bonuses are exact; effects with no single number
 * (stagger, paralysis, detection, magicka cost) are estimates of how much they are worth.
 */
function valueTable(g: Goal): Table {
  const t: Table = {}
  const put = (entries: Table) => {
    for (const [id, gains] of Object.entries(entries)) {
      t[id] = gains.map((x, i) => ({ off: (t[id]?.[i]?.off ?? 1) * (x.off ?? 1), def: (t[id]?.[i]?.def ?? 1) * (x.def ?? 1) }))
    }
  }
  const physical = !['destruction', 'summons', 'boundBow'].includes(g.source)
  const caster = g.source === 'destruction' || g.source === 'summons' || g.source === 'boundBow' || g.illusion || g.defense === 'mageArmor'
  const bow = g.source === 'bow' || g.source === 'boundBow'
  const oneHand = g.source === 'oneHanded' || g.source === 'dualWield' || g.source === 'dagger'

  if (bow) {
    put({
      'archery.overdraw': off(...additive(5)),
      'archery.eagleEye': off(1.03),
      'archery.steadyHand': off(1.05, 1.04),
      'archery.powerShot': def(1.15),
      'archery.quickShot': off(1.3),
      'archery.criticalShot': off(1.03, 1.02, 1.02),
      'archery.hunters': off(1.005),
      'archery.ranger': def(1.08),
      'archery.bullseye': both(1.05, 1.1),
    })
  }
  if (g.source === 'boundBow') {
    put({
      'conjuration.mysticBinding': off(24 / 18),
      'conjuration.soulStealer': off(1.06),
      'conjuration.oblivionBinding': def(1.03),
      'conjuration.apprentice': off(1.01),
      'conjuration.adept': off(1.08),
    })
  }
  if (oneHand) {
    put({
      'oneHanded.armsman': off(...additive(5)),
      'oneHanded.stance': off(1.06),
      'oneHanded.savage': off(1.12),
      'oneHanded.critCharge': off(1.04),
      'oneHanded.paralyzing': both(1.05, 1.05),
    })
    if (g.source !== 'dagger') put({ 'oneHanded.boneBreaker': off(1.08, 1.07, 1.06) })
    if (g.source === 'dualWield') put({ 'oneHanded.dualFlurry': off(1.2, 1.35 / 1.2), 'oneHanded.dualSavagery': off(1.25) })
    if (g.source === 'dagger') put({ 'oneHanded.dualFlurry': off(1.08, 1.05) })
  }
  if (g.source === 'twoHanded') {
    put({
      'twoHanded.barbarian': off(...additive(5)),
      'twoHanded.stance': off(1.06),
      'twoHanded.skullcrusher': off(1.08, 1.07, 1.06),
      'twoHanded.devastating': off(1.12),
      'twoHanded.greatCharge': off(1.04),
      'twoHanded.sweep': off(1.1),
      'twoHanded.warmaster': both(1.05, 1.05),
    })
  }
  if (g.source === 'destruction') {
    put({
      'destruction.flames': off(1.25, 1.5 / 1.25),
      'destruction.intenseFlames': def(1.05),
      'destruction.apprentice': off(1.05),
      'destruction.adept': off(1.1),
      'destruction.expert': off(1.25),
      'destruction.master': off(1.05),
      'destruction.dual': off(1.1),
      'destruction.impact': def(1.4),
      'destruction.runeMaster': off(1.02),
    })
  }
  if (g.source === 'summons') {
    put({
      'conjuration.apprentice': off(1.05),
      'conjuration.adept': off(1.1),
      'conjuration.expert': off(1.2),
      'conjuration.master': off(1.1),
      'conjuration.dual': off(1.1),
      'conjuration.summoner': def(1.03, 1.02),
      'conjuration.atromancy': off(1.15),
      'conjuration.elementalPotency': off(1.5),
      'conjuration.necromancy': off(1.1),
      'conjuration.darkSouls': off(1.15),
      'conjuration.twinSouls': both(2, 1.3),
    })
  }

  if (g.stealth || g.source === 'dagger') {
    put({
      'sneak.stealth': def(1.15, 1.04, 1.04, 1.03, 1.03),
      'sneak.muffled': def(1.08),
      'sneak.lightFoot': def(1.01),
      'sneak.silentRoll': def(1.04),
      'sneak.silence': def(1.1),
      'sneak.shadowWarrior': def(1.12),
    })
    // Sneak multipliers, weighted for roughly half of all hits landing from stealth.
    if (bow) put({ 'sneak.deadlyAim': off(1.25) })
    if (oneHand) put({ 'sneak.backstab': off(1.5) })
    if (g.source === 'dagger') put({ 'sneak.assassin': off(1.75) })
    if (caster) put({ 'illusion.quiet': def(1.12) })
  }
  if (g.illusion) {
    put({
      'illusion.animage': def(1.03),
      'illusion.kindred': def(1.15),
      'illusion.quiet': def(1.05),
      'illusion.dual': def(1.25),
      'illusion.apprentice': def(1.03),
      'illusion.adept': def(1.06),
      'illusion.expert': def(1.12),
      'illusion.master': def(1.06),
      'illusion.hypnotic': def(1.1),
      'illusion.terror': def(1.1),
      'illusion.rage': def(1.2),
      'illusion.masterMind': def(1.3),
    })
  }

  if (g.defense === 'heavy') {
    put({
      'heavyArmor.juggernaut': armorRanks, 'heavyArmor.wellFitted': def(1.1), 'heavyArmor.tower': def(1.06), 'heavyArmor.matching': def(1.1),
      'heavyArmor.reflect': def(1.05), 'heavyArmor.cushioned': def(1.01), 'heavyArmor.conditioning': def(1.08),
    })
  }
  if (g.defense === 'light') {
    put({
      'lightArmor.agile': armorRanks, 'lightArmor.customFit': def(1.1), 'lightArmor.matching': def(1.1),
      'lightArmor.unhindered': def(1.06), 'lightArmor.windWalker': def(1.08), 'lightArmor.deft': def(1.08),
    })
  }
  if (g.defense === 'mageArmor') {
    put({
      'alteration.apprentice': def(1.02), 'alteration.mageArmor': def(1.15, 1.08, 1.06), 'alteration.adept': def(1.03),
      'alteration.stability': def(1.08), 'alteration.expert': def(1.05), 'alteration.master': def(1.03),
    })
  }
  // Magic resistance and spell absorption help whatever you wear.
  put({ 'alteration.magicResist': def(1.08, 1.07, 1.06), 'alteration.atronach': def(1.12) })

  if (g.shield && (g.source === 'oneHanded' || g.source === 'destruction' || g.source === 'summons')) {
    put({
      'block.shieldWall': def(1.06, 1.05, 1.05, 1.04, 1.04), 'block.deflect': def(1.05), 'block.elemental': def(1.12), 'block.runner': def(1.04),
      'block.powerBash': def(1.04), 'block.deadlyBash': off(1.03), 'block.disarming': def(1.05), 'block.reflexes': def(1.08), 'block.charge': def(1.06),
    })
  }
  if (g.healing) {
    put({
      'restoration.novice': def(1.05), 'restoration.regeneration': def(1.15), 'restoration.apprentice': def(1.03), 'restoration.adept': def(1.05),
      'restoration.expert': def(1.04), 'restoration.dual': def(1.04), 'restoration.avoidDeath': def(1.15), 'restoration.wardAbsorb': def(1.02),
      'restoration.necromage': def(1.03),
    })
    if (physical) put({ 'restoration.respite': both(1.05, 1.03) })
  }
  if (g.source === 'destruction' || g.source === 'summons') put({ 'restoration.recovery': off(1.08, 1.06) })
  else if (caster) put({ 'restoration.recovery': def(1.04, 1.03) })

  if (g.crafting) {
    const armored = g.defense === 'heavy' || g.defense === 'light'
    put({
      'enchanting.enchanter': Array.from({ length: 5 }, () => ({ off: 1.06, def: armored || g.defense === 'mageArmor' ? 1.05 : 1.02 })),
      'enchanting.insightful': both(1.08, 1.02),
      'enchanting.corpus': def(1.06),
      'enchanting.extraEffect': both(1.3, 1.2),
    })
    if (physical) {
      put({
        'enchanting.fire': off(1.03), 'enchanting.frost': off(1.03), 'enchanting.storm': off(1.03),
        'smithing.steel': off(1.03), 'smithing.arcane': both(1.1, armored ? 1.06 : 1),
        'smithing.dwarven': off(1.03), 'smithing.orcish': off(1.04), 'smithing.ebony': off(1.06), 'smithing.daedric': off(1.05),
        'smithing.elven': off(1.03), 'smithing.advanced': off(1), 'smithing.glass': off(1.05), 'smithing.dragon': off(1.01),
      })
    }
    if (g.defense === 'heavy') put({ 'smithing.dwarven': def(1.03), 'smithing.orcish': def(1.04), 'smithing.ebony': def(1.05), 'smithing.daedric': def(1.05), 'smithing.dragon': def(1.02) })
    if (g.defense === 'light') put({ 'smithing.elven': def(1.03), 'smithing.advanced': def(1.03), 'smithing.glass': def(1.05), 'smithing.dragon': def(1.06) })
  }
  return t
}

const WEIGHTS: Record<Priority, { off: number; def: number }> = {
  offense: { off: 0.75, def: 0.25 },
  balanced: { off: 0.5, def: 0.5 },
  defense: { off: 0.3, def: 0.7 },
}

export interface Plan {
  perks: Record<string, number>
  used: number
  budget: number
  /** Combined multipliers versus taking no perks at all. */
  offense: number
  defense: number
  bySkill: { id: SkillId; perks: number }[]
}

interface TreeBest { value: number; ranks: number[] }

/**
 * Exact search inside one tree: walk every legal combination of ranks (prerequisites
 * respected) and keep the best-scoring one for each number of perk points spent.
 */
function solveTree(perks: Perk[], gains: (p: Perk, rank: number) => number, budget: number): (TreeBest | undefined)[] {
  const index = new Map(perks.map((p, i) => [p.id, i]))
  // A perk only matters if it, or something it unlocks, is worth points.
  const useful = perks.map((p) => p.ranks.some((_, r) => gains(p, r) > 0))
  for (let pass = 0; pass < perks.length; pass++) {
    perks.forEach((p, i) => {
      if (useful[i]) for (const r of p.requires) useful[index.get(r)!] = true
    })
  }
  const best: (TreeBest | undefined)[] = Array(budget + 1).fill(undefined)
  const ranks = Array<number>(perks.length).fill(0)
  const walk = (i: number, used: number, value: number) => {
    if (i === perks.length) {
      if (!best[used] || value > best[used]!.value) best[used] = { value, ranks: [...ranks] }
      return
    }
    const p = perks[i]
    ranks[i] = 0
    walk(i + 1, used, value)
    if (!useful[i]) return
    if (p.requires.length && !p.requires.some((r) => ranks[index.get(r)!] > 0)) return
    let v = value
    for (let r = 1; r <= p.ranks.length && used + r <= budget; r++) {
      v += gains(p, r - 1)
      ranks[i] = r
      walk(i + 1, used + r, v)
    }
    ranks[i] = 0
  }
  walk(0, 0, 0)
  return best
}

/**
 * Finds the perk set with the highest score for a goal.
 *
 * Damage and survivability bonuses multiply, so the score is a weighted sum of their
 * logarithms. That makes it additive per perk, which lets an exact tree search per skill
 * and a knapsack across the 18 skills find the true optimum of the model, not a guess.
 */
export function optimize(goal: Goal): Plan {
  const table = valueTable(goal)
  const w = WEIGHTS[goal.priority]
  const budget = Math.max(0, Math.min(250, Math.round(goal.level) - 1))
  const gains = (p: Perk, rank: number) => {
    const g = table[p.id]?.[rank]
    return g ? w.off * Math.log(g.off ?? 1) + w.def * Math.log(g.def ?? 1) : 0
  }

  const trees = SKILLS.map((s) => ({ skill: s, best: solveTree(s.perks, gains, budget) }))
  // Knapsack across trees: dp[b] = best total score spending exactly b points.
  let dp: ({ value: number; picks: number[] } | undefined)[] = Array(budget + 1).fill(undefined)
  dp[0] = { value: 0, picks: [] }
  for (const tree of trees) {
    const next: typeof dp = Array(budget + 1).fill(undefined)
    for (let b = 0; b <= budget; b++) {
      const cur = dp[b]
      if (!cur) continue
      for (let k = 0; b + k <= budget; k++) {
        const option = tree.best[k]
        if (!option) continue
        const value = cur.value + option.value
        if (!next[b + k] || value > next[b + k]!.value) next[b + k] = { value, picks: [...cur.picks, k] }
      }
    }
    dp = next
  }
  // Fewest points among the best scores: never spend a perk that adds nothing.
  let winner = dp[0]!
  for (const cell of dp) if (cell && cell.value > winner.value + 1e-9) winner = cell

  const perks: Record<string, number> = {}
  let offense = 1
  let defense = 1
  const bySkill: Plan['bySkill'] = []
  trees.forEach((tree, i) => {
    const k = winner.picks[i]
    if (!k) return
    bySkill.push({ id: tree.skill.id, perks: k })
    tree.best[k]!.ranks.forEach((rank, j) => {
      if (!rank) return
      const p = tree.skill.perks[j]
      perks[p.id] = rank
      for (let r = 0; r < rank; r++) {
        offense *= table[p.id]?.[r]?.off ?? 1
        defense *= table[p.id]?.[r]?.def ?? 1
      }
    })
  })
  bySkill.sort((a, b) => b.perks - a.perks)
  return { perks, used: Object.values(perks).reduce((a, b) => a + b, 0), budget, offense, defense, bySkill }
}

/** Replace a build's perks with a plan, raising skills to the requirements and training to afford it. */
export function applyPlan(build: Build, plan: Plan): Build {
  let next: Build = { ...build, perks: {} }
  // Parents are listed before children in the data, so prerequisites are always in place.
  for (const s of SKILLS) for (const p of s.perks) for (let r = 0; r < (plan.perks[p.id] ?? 0); r++) next = addPerkRank(next, p.id)
  return trainToAffordPerks(next, plan.bySkill.map((x) => x.id))
}

export function describeGoal(g: Goal): string {
  const parts = [SOURCES.find((s) => s.id === g.source)!.name, DEFENSES.find((d) => d.id === g.defense)!.name.split(' (')[0].split(' —')[0]]
  if (g.stealth) parts.push('stealth')
  if (g.illusion) parts.push('illusion')
  if (g.shield) parts.push('shield')
  if (g.healing) parts.push('healing')
  if (g.crafting) parts.push('crafting')
  return parts.join(' · ')
}

export const perkName = (id: string) => PERK_BY_ID[id].name
