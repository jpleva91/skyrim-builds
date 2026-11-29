import { BASE_SKILL, RACE_BY_ID, type RaceId } from '@/data/races'
import { PERK_BY_ID, SKILL_BY_ID, SKILL_IDS, SKILLS, type Perk, type SkillId } from '@/data/skills'

export type Attribute = 'health' | 'magicka' | 'stamina'

export interface QuestStep {
  /** Catalog quest id, or `custom:<uuid>` with a `label`. */
  id: string
  label?: string
  done?: boolean
}

export interface Build {
  id: string
  name: string
  description?: string
  race: RaceId
  skills: Record<SkillId, number>
  /** How many times each skill has been made Legendary. */
  legendary: Partial<Record<SkillId, number>>
  /** perk id → ranks taken */
  perks: Record<string, number>
  /** Level-up choices spent on each attribute. */
  attributes: Record<Attribute, number>
  quests: QuestStep[]
  updatedAt: number
  /** Set on premade builds; saved copies keep it as provenance. */
  preset?: string
}

export const MAX_SKILL = 100

export function startingSkills(race: RaceId): Record<SkillId, number> {
  const r = RACE_BY_ID[race]
  const out = {} as Record<SkillId, number>
  for (const id of SKILL_IDS) out[id] = BASE_SKILL + (id === r.major ? 10 : r.minor.includes(id) ? 5 : 0)
  return out
}

/** Character XP earned raising one skill from `from` to `to`: each skill-up grants XP equal to the new skill level. */
export function skillXp(from: number, to: number): number {
  if (to <= from) return 0
  return (to * (to + 1)) / 2 - (from * (from + 1)) / 2
}

/** Total character XP needed to *reach* a level. Going from L to L+1 costs 25·(L+3). */
export function xpForLevel(level: number): number {
  return 12.5 * (level * level + 5 * level - 6)
}

export function levelFromXp(xp: number): number {
  let level = 1
  while (xpForLevel(level + 1) <= xp) level++
  return level
}

export function totalXp(build: Build): number {
  const start = startingSkills(build.race)
  let xp = 0
  for (const id of SKILL_IDS) {
    const resets = build.legendary[id] ?? 0
    if (resets === 0) {
      xp += skillXp(start[id], build.skills[id])
    } else {
      // First run from the racial start to 100, later runs from 15, then the current climb from 15.
      xp += skillXp(start[id], MAX_SKILL) + (resets - 1) * skillXp(BASE_SKILL, MAX_SKILL) + skillXp(BASE_SKILL, build.skills[id])
    }
  }
  return xp
}

export function perksUsed(build: Build, skill?: SkillId): number {
  let n = 0
  for (const [id, rank] of Object.entries(build.perks)) if (!skill || PERK_BY_ID[id]?.skill === skill) n += rank
  return n
}

export interface Stats {
  xp: number
  level: number
  /** Progress to the next level, 0–1. */
  progress: number
  perkPoints: number
  perksUsed: number
  perksLeft: number
  /** Lowest character level that affords the chosen perks. */
  levelForPerks: number
  attributePoints: number
  attributesUsed: number
  health: number
  magicka: number
  stamina: number
  carryWeight: number
}

export function computeStats(build: Build): Stats {
  const xp = totalXp(build)
  const level = levelFromXp(xp)
  const cur = xpForLevel(level)
  const used = perksUsed(build)
  const a = build.attributes
  const extraPockets = (build.perks['pickpocket.extraPockets'] ?? 0) > 0 ? 100 : 0
  return {
    xp,
    level,
    progress: (xp - cur) / (xpForLevel(level + 1) - cur),
    perkPoints: level - 1,
    perksUsed: used,
    perksLeft: level - 1 - used,
    levelForPerks: used + 1,
    attributePoints: level - 1,
    attributesUsed: a.health + a.magicka + a.stamina,
    health: 100 + 10 * a.health,
    magicka: 100 + (RACE_BY_ID[build.race].bonusMagicka ?? 0) + 10 * a.magicka,
    stamina: 100 + 10 * a.stamina,
    carryWeight: 300 + 5 * a.stamina + extraPockets,
  }
}

export function rankOf(build: Build, perkId: string): number {
  return build.perks[perkId] ?? 0
}

export function prereqMet(build: Build, perk: Perk): boolean {
  return perk.requires.length === 0 || perk.requires.some((r) => rankOf(build, r) > 0)
}

export type PerkState = 'maxed' | 'partial' | 'available' | 'needsSkill' | 'locked'

export function perkState(build: Build, perk: Perk): PerkState {
  const rank = rankOf(build, perk.id)
  if (rank >= perk.ranks.length) return 'maxed'
  if (rank > 0) return 'partial'
  if (!prereqMet(build, perk)) return 'locked'
  return build.skills[perk.skill] >= perk.ranks[0] ? 'available' : 'needsSkill'
}

/** Drop any perk rank whose skill requirement or prerequisite no longer holds. */
export function sanitize(build: Build): Build {
  const perks = { ...build.perks }
  let changed = true
  while (changed) {
    changed = false
    for (const [id, rank] of Object.entries(perks)) {
      const perk = PERK_BY_ID[id]
      if (!perk || rank <= 0) {
        delete perks[id]
        changed = true
        continue
      }
      let ok = Math.min(rank, perk.ranks.length)
      while (ok > 0 && perk.ranks[ok - 1] > build.skills[perk.skill]) ok--
      if (ok > 0 && perk.requires.length > 0 && !perk.requires.some((r) => (perks[r] ?? 0) > 0)) ok = 0
      if (ok !== rank) {
        if (ok === 0) delete perks[id]
        else perks[id] = ok
        changed = true
      }
    }
  }
  return { ...build, perks }
}

/**
 * Take the next rank of a perk. The planner is forgiving: it raises the skill to the
 * rank's requirement and takes the shortest missing chain of prerequisites for you.
 */
export function addPerkRank(build: Build, perkId: string): Build {
  const perk = PERK_BY_ID[perkId]
  if (!perk) return build
  const rank = rankOf(build, perkId)
  if (rank >= perk.ranks.length) return build
  let next: Build = { ...build, perks: { ...build.perks }, skills: { ...build.skills } }
  if (!prereqMet(next, perk)) {
    const chain = cheapestChain(next, perk)
    for (const id of chain) next = addPerkRank(next, id)
  }
  next.perks[perkId] = rank + 1
  next.skills[perk.skill] = Math.max(next.skills[perk.skill], perk.ranks[rank])
  return next
}

/** Missing prerequisite perks (root first), choosing the parent path that costs the fewest new perks. */
function cheapestChain(build: Build, perk: Perk): string[] {
  let best: string[] | null = null
  for (const parentId of perk.requires) {
    const parent = PERK_BY_ID[parentId]
    const chain = rankOf(build, parentId) > 0 ? [] : [...(prereqMet(build, parent) ? [] : cheapestChain(build, parent)), parentId]
    if (!best || chain.length < best.length) best = chain
  }
  return best ?? []
}

export function removePerkRank(build: Build, perkId: string): Build {
  const rank = rankOf(build, perkId)
  if (rank <= 0) return build
  const perks = { ...build.perks, [perkId]: rank - 1 }
  return sanitize({ ...build, perks })
}

export function setSkill(build: Build, skill: SkillId, value: number): Build {
  const floor = (build.legendary[skill] ?? 0) > 0 ? BASE_SKILL : startingSkills(build.race)[skill]
  const v = Math.max(floor, Math.min(MAX_SKILL, Math.round(value)))
  return sanitize({ ...build, skills: { ...build.skills, [skill]: v } })
}

/** Lowest level this skill can sit at without losing a chosen perk. */
export function skillFloorForPerks(build: Build, skill: SkillId): number {
  let floor = 0
  for (const perk of SKILL_BY_ID[skill].perks) {
    const rank = rankOf(build, perk.id)
    if (rank > 0) floor = Math.max(floor, perk.ranks[rank - 1])
  }
  return floor
}

export function setRace(build: Build, race: RaceId): Build {
  const oldStart = startingSkills(build.race)
  const newStart = startingSkills(race)
  const skills = { ...build.skills }
  for (const id of SKILL_IDS) {
    if ((build.legendary[id] ?? 0) > 0) continue
    // Untouched skills follow the new race; trained skills keep their level.
    skills[id] = skills[id] === oldStart[id] ? newStart[id] : Math.max(skills[id], newStart[id])
  }
  return sanitize({ ...build, race, skills })
}

/** Skill at 100 → reset to 15, refund its perks, keep the XP. */
export function makeLegendary(build: Build, skill: SkillId): Build {
  if (build.skills[skill] < MAX_SKILL) return build
  const perks = { ...build.perks }
  for (const p of SKILL_BY_ID[skill].perks) delete perks[p.id]
  return {
    ...build,
    perks,
    skills: { ...build.skills, [skill]: BASE_SKILL },
    legendary: { ...build.legendary, [skill]: (build.legendary[skill] ?? 0) + 1 },
  }
}

export function undoLegendary(build: Build, skill: SkillId): Build {
  const n = build.legendary[skill] ?? 0
  if (n <= 0) return build
  const legendary = { ...build.legendary, [skill]: n - 1 }
  if (n === 1) delete legendary[skill]
  return { ...build, legendary, skills: { ...build.skills, [skill]: MAX_SKILL } }
}

export function setAttribute(build: Build, attr: Attribute, value: number): Build {
  return { ...build, attributes: { ...build.attributes, [attr]: Math.max(0, Math.round(value)) } }
}

export function newBuild(race: RaceId = 'nord', name = 'Untitled build'): Build {
  return {
    id: crypto.randomUUID(),
    name,
    race,
    skills: startingSkills(race),
    legendary: {},
    perks: {},
    attributes: { health: 0, magicka: 0, stamina: 0 },
    quests: [],
    updatedAt: Date.now(),
  }
}

/** Raise skills (cheapest skill-ups first, among `order`) until the character level affords the chosen perks. */
export function trainToAffordPerks(build: Build, order: SkillId[] = SKILL_IDS): Build {
  const skills = { ...build.skills }
  let next = { ...build, skills }
  const need = perksUsed(build) + 1
  let guard = 0
  while (levelFromXp(totalXp(next)) < need && guard++ < 5000) {
    const candidates = order.filter((id) => skills[id] < MAX_SKILL)
    const pool = candidates.length ? candidates : SKILL_IDS.filter((id) => skills[id] < MAX_SKILL)
    if (!pool.length) break
    const lowest = pool.reduce((a, b) => (skills[b] < skills[a] ? b : a))
    skills[lowest]++
    next = { ...build, skills }
  }
  return next
}

/** Structural check used when loading builds from storage, share links or the cloud. */
export function parseBuild(raw: unknown): Build | null {
  if (!raw || typeof raw !== 'object') return null
  const b = raw as Partial<Build>
  if (typeof b.name !== 'string' || !b.race || !(b.race in RACE_BY_ID)) return null
  const start = startingSkills(b.race)
  const skills = {} as Record<SkillId, number>
  const legendary: Partial<Record<SkillId, number>> = {}
  for (const id of SKILL_IDS) {
    const resets = Math.max(0, Math.min(50, Math.floor(Number(b.legendary?.[id]) || 0)))
    if (resets) legendary[id] = resets
    const v = Math.round(Number(b.skills?.[id]))
    const floor = resets ? BASE_SKILL : start[id]
    skills[id] = Number.isFinite(v) ? Math.max(floor, Math.min(MAX_SKILL, v)) : floor
  }
  const perks: Record<string, number> = {}
  for (const [id, rank] of Object.entries(b.perks ?? {})) {
    const n = Math.floor(Number(rank))
    if (PERK_BY_ID[id] && n > 0) perks[id] = n
  }
  const num = (v: unknown) => Math.max(0, Math.min(1000, Math.floor(Number(v) || 0)))
  const quests: QuestStep[] = Array.isArray(b.quests)
    ? b.quests
        .filter((q): q is QuestStep => !!q && typeof q.id === 'string')
        .slice(0, 300)
        .map((q) => ({ id: q.id.slice(0, 80), label: typeof q.label === 'string' ? q.label.slice(0, 200) : undefined, done: !!q.done }))
    : []
  return sanitize({
    id: typeof b.id === 'string' ? b.id : crypto.randomUUID(),
    name: b.name.slice(0, 80) || 'Untitled build',
    description: typeof b.description === 'string' ? b.description.slice(0, 2000) : undefined,
    race: b.race,
    skills,
    legendary,
    perks,
    attributes: { health: num(b.attributes?.health), magicka: num(b.attributes?.magicka), stamina: num(b.attributes?.stamina) },
    quests,
    updatedAt: Number(b.updatedAt) || Date.now(),
    preset: typeof b.preset === 'string' ? b.preset : undefined,
  })
}

export const TOTAL_PERKS = SKILLS.reduce((n, s) => n + s.perks.reduce((m, p) => m + p.ranks.length, 0), 0)
