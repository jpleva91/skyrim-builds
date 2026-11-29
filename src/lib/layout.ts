import type { Perk, Skill } from '@/data/skills'

export interface Node {
  perk: Perk
  /** 0–1 across, 0–1 up (0 = root at the bottom, like the in-game constellations). */
  x: number
  y: number
}

const cache = new Map<string, Node[]>()

/**
 * Lays a perk tree out as a constellation: height follows the skill requirement,
 * branches fan out left to right, and perks with two parents sit between them.
 */
export function layoutSkill(skill: Skill): Node[] {
  const hit = cache.get(skill.id)
  if (hit) return hit

  const byId = new Map(skill.perks.map((p) => [p.id, p]))
  const children = new Map<string, Perk[]>()
  for (const p of skill.perks) {
    if (p.requires.length === 1) children.set(p.requires[0], [...(children.get(p.requires[0]) ?? []), p])
  }
  const x = new Map<string, number>()
  let column = 0
  const place = (p: Perk): number => {
    const kids = children.get(p.id) ?? []
    const v = kids.length ? kids.map(place).reduce((a, b) => a + b, 0) / kids.length : column++
    x.set(p.id, v)
    return v
  }
  const root = skill.perks.find((p) => p.requires.length === 0)!
  place(root)

  // Perks with two parents (and anything hanging off them) sit between those parents.
  const shift = (p: Perk, to: number) => {
    x.set(p.id, to)
    for (const k of children.get(p.id) ?? []) shift(k, to)
  }
  for (const p of skill.perks) {
    if (p.requires.length > 1) shift(p, p.requires.map((r) => x.get(r) ?? 0).reduce((a, b) => a + b, 0) / p.requires.length)
  }
  const maxCol = column - 1

  const y = new Map<string, number>()
  const GAP = 0.15
  const height = (p: Perk): number => {
    const known = y.get(p.id)
    if (known !== undefined) return known
    const parents = p.requires.map((r) => height(byId.get(r)!))
    const v = Math.max(p.ranks[0] / 100, ...parents.map((h) => h + GAP))
    y.set(p.id, v)
    return v
  }
  skill.perks.forEach(height)
  const maxY = Math.max(...y.values())

  const nodes = skill.perks.map((perk) => ({ perk, x: maxCol > 0 ? x.get(perk.id)! / maxCol : 0.5, y: y.get(perk.id)! / maxY }))
  cache.set(skill.id, nodes)
  return nodes
}
