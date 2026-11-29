import {
  addPerkRank, computeStats, newBuild, trainToAffordPerks,
  type Attribute, type Build, type QuestStep,
} from '@/lib/engine'
import type { RaceId } from './races'
import { ROUTE_BY_ID } from './quests'
import type { SkillGroup, SkillId } from './skills'

export interface Preset {
  id: string
  name: string
  tagline: string
  archetype: SkillGroup | 'hybrid'
  race: RaceId
  description: string
  /** Skills to train first, in order of importance. */
  focus: SkillId[]
  /** Share of level-ups per attribute, e.g. 2:0:1. */
  attributes: Record<Attribute, number>
  perks: Partial<Record<SkillId, Record<string, number>>>
  route: string
  gear: string
  /** Optional levelling plan, shown on the build's guide page. */
  stages?: { name: string; levels: string; plan: string }[]
}

export const PRESETS: Preset[] = [
  {
    id: 'stealth-archer', name: 'Stealth Archer', tagline: 'The build everyone ends up playing.', archetype: 'thief', race: 'bosmer',
    description: 'Open every fight from the dark with a triple-damage arrow, then vanish. Slow time on zoom makes long shots trivial.',
    focus: ['archery', 'sneak', 'lightArmor'], attributes: { health: 3, magicka: 0, stamina: 2 },
    perks: {
      archery: { overdraw: 5, eagleEye: 1, steadyHand: 2, powerShot: 1, quickShot: 1, bullseye: 1 },
      sneak: { stealth: 1, backstab: 1, deadlyAim: 1, muffled: 1, lightFoot: 1, silentRoll: 1, silence: 1, shadowWarrior: 1 },
      lightArmor: { agile: 3, customFit: 1, unhindered: 1 },
    },
    route: 'hunter-trail', gear: 'Best bow you can temper, Shrouded or Nightingale armor.',
  },
  {
    id: 'knight', name: 'Sword & Board Knight', tagline: 'Nothing gets past the shield.', archetype: 'warrior', race: 'imperial',
    description: 'A tank that blocks arrows, shrugs off spells and bashes casters out of their channel. Slow to kill, impossible to hurry.',
    focus: ['oneHanded', 'block', 'heavyArmor'], attributes: { health: 3, magicka: 0, stamina: 2 },
    perks: {
      oneHanded: { armsman: 5, stance: 1, savage: 1, bladesman: 3 },
      block: { shieldWall: 3, deflect: 1, elemental: 1, runner: 1, powerBash: 1, deadlyBash: 1, disarming: 1, reflexes: 1, charge: 1 },
      heavyArmor: { juggernaut: 5, wellFitted: 1, tower: 1, matching: 1 },
      restoration: { novice: 1, regeneration: 1, respite: 1 },
    },
    route: 'warrior-road', gear: 'Sword, Spellbreaker, a matched heavy set.',
  },
  {
    id: 'berserker', name: 'Two-Handed Berserker', tagline: 'One swing, one problem solved.', archetype: 'warrior', race: 'orc',
    description: 'Warhammer power attacks that ignore most armor, forged and tempered by your own hand. Pop Berserker Rage for anything with a health bar.',
    focus: ['twoHanded', 'heavyArmor', 'smithing'], attributes: { health: 3, magicka: 0, stamina: 2 },
    perks: {
      twoHanded: { barbarian: 5, stance: 1, skullcrusher: 3, devastating: 1, greatCharge: 1, sweep: 1, warmaster: 1 },
      heavyArmor: { juggernaut: 5, wellFitted: 1, tower: 1, matching: 1, reflect: 1, fists: 1, cushioned: 1, conditioning: 1 },
      smithing: { steel: 1, dwarven: 1, orcish: 1, ebony: 1, daedric: 1, arcane: 1 },
    },
    route: 'warrior-road', gear: 'Volendrung early, a self-forged Daedric warhammer late.',
  },
  {
    id: 'destruction-mage', name: 'Pure Destruction Mage', tagline: 'Robes, no weapons, no regrets.', archetype: 'mage', race: 'altmer',
    description: 'Dual-cast staggers lock enemies in place while mage armor and spell absorption keep you standing. Enchanting eventually makes Destruction free.',
    focus: ['destruction', 'alteration', 'enchanting', 'restoration'], attributes: { health: 1, magicka: 3, stamina: 0 },
    perks: {
      destruction: { novice: 1, flames: 2, intenseFlames: 1, frost: 2, deepFreeze: 1, shock: 2, disintegrate: 1, apprentice: 1, runeMaster: 1, adept: 1, expert: 1, master: 1, dual: 1, impact: 1 },
      alteration: { novice: 1, apprentice: 1, mageArmor: 3, magicResist: 3, adept: 1, stability: 1, expert: 1, atronach: 1 },
      restoration: { novice: 1, apprentice: 1, regeneration: 1, respite: 1, recovery: 2, avoidDeath: 1 },
      enchanting: { enchanter: 5, insightful: 1, corpus: 1, extraEffect: 1 },
    },
    route: 'mage-apprenticeship', gear: "Archmage's Robes, then four pieces of Fortify Destruction.",
  },
  {
    id: 'necromancer', name: 'Necromancer', tagline: 'Let the dead do the work.', archetype: 'mage', race: 'breton',
    description: 'Two permanent thralls fight while you cast unheard from the back. Every corpse is a reinforcement.',
    focus: ['conjuration', 'illusion', 'alteration', 'restoration'], attributes: { health: 1, magicka: 2, stamina: 0 },
    perks: {
      conjuration: { novice: 1, necromancy: 1, darkSouls: 1, dual: 1, apprentice: 1, adept: 1, expert: 1, master: 1, summoner: 2, atromancy: 1, twinSouls: 1 },
      illusion: { novice: 1, animage: 1, kindred: 1, quiet: 1 },
      alteration: { novice: 1, apprentice: 1, mageArmor: 3, magicResist: 3 },
      restoration: { novice: 1, regeneration: 1, necromage: 1, recovery: 2 },
    },
    route: 'mage-apprenticeship', gear: 'Robes of Conjuration, the Black Star for human souls.',
  },
  {
    id: 'illusion-assassin', name: 'Illusion Assassin', tagline: 'They kill each other. You tidy up.', archetype: 'hybrid', race: 'dunmer',
    description: 'Silent Frenzy turns a room on itself; Invisibility and a fifteen-times dagger finish whoever is left.',
    focus: ['illusion', 'sneak', 'oneHanded'], attributes: { health: 2, magicka: 2, stamina: 1 },
    perks: {
      illusion: { novice: 1, animage: 1, kindred: 1, quiet: 1, dual: 1, apprentice: 1, adept: 1, expert: 1, master: 1, hypnotic: 1, terror: 1, rage: 1, masterMind: 1 },
      sneak: { stealth: 1, backstab: 1, deadlyAim: 1, assassin: 1, muffled: 1, lightFoot: 1, silentRoll: 1, silence: 1, shadowWarrior: 1 },
      oneHanded: { armsman: 5, dualFlurry: 2 },
    },
    route: 'shadow-path', gear: "Mehrunes' Razor, Shrouded gloves for doubled dagger sneak attacks.",
  },
  {
    id: 'spellsword', name: 'Spellsword', tagline: 'Blade in the right hand, fire in the left.', archetype: 'hybrid', race: 'redguard',
    description: 'A light-armored duelist who opens with flames, closes with a sword and heals on the move.',
    focus: ['oneHanded', 'destruction', 'lightArmor', 'alteration', 'restoration'], attributes: { health: 2, magicka: 2, stamina: 1 },
    perks: {
      oneHanded: { armsman: 5, stance: 1, savage: 1, critCharge: 1, bladesman: 2, paralyzing: 1 },
      destruction: { novice: 1, apprentice: 1, adept: 1, flames: 2, intenseFlames: 1 },
      alteration: { novice: 1, apprentice: 1, magicResist: 3 },
      lightArmor: { agile: 5, customFit: 1, unhindered: 1, windWalker: 1 },
      restoration: { novice: 1, regeneration: 1, respite: 1, recovery: 1 },
    },
    route: 'dragonborn-classic', gear: 'Enchanted sword, light armor, Lover Stone for the spread of skills.',
  },
  {
    id: 'whirlwind', name: 'Dual-Wield Whirlwind', tagline: 'Highest melee damage in the game.', archetype: 'warrior', race: 'nord',
    description: 'Two swords, faster swings and power attacks that melt bosses. No block, so light armor and footwork carry the defense.',
    focus: ['oneHanded', 'lightArmor', 'smithing'], attributes: { health: 3, magicka: 0, stamina: 2 },
    perks: {
      oneHanded: { armsman: 5, stance: 1, savage: 1, bladesman: 3, dualFlurry: 2, dualSavagery: 1 },
      lightArmor: { agile: 5, customFit: 1, unhindered: 1, windWalker: 1, matching: 1, deft: 1 },
      smithing: { steel: 1, elven: 1, advanced: 1, glass: 1, arcane: 1 },
    },
    route: 'warrior-road', gear: 'Two tempered swords; put Elemental Fury on anything unenchanted.',
  },
  {
    id: 'crafter', name: 'Master Crafter', tagline: 'Break the game at the workbench.', archetype: 'hybrid', race: 'breton',
    description: 'Not a combat style but a foundation: Smithing, Enchanting and Alchemy feeding each other until any weapon you pick up wins.',
    focus: ['smithing', 'enchanting', 'alchemy', 'speech'], attributes: { health: 2, magicka: 1, stamina: 1 },
    perks: {
      smithing: { steel: 1, arcane: 1, dwarven: 1, orcish: 1, ebony: 1, daedric: 1, dragon: 1 },
      enchanting: { enchanter: 5, insightful: 1, corpus: 1, extraEffect: 1 },
      alchemy: { alchemist: 5, physician: 1, benefactor: 1 },
      speech: { haggling: 1, allure: 1, merchant: 1 },
    },
    route: 'crafting-track', gear: 'Four pieces each of Fortify Smithing and Fortify Alchemy.',
  },
  {
    id: 'master-thief', name: 'Master Thief', tagline: 'If it is not nailed down, it is yours.', archetype: 'thief', race: 'argonian',
    description: 'A non-combat specialist: every lock, every pocket and a fence in every city. Pair it with any follower who can fight.',
    focus: ['sneak', 'lockpicking', 'pickpocket', 'speech', 'lightArmor'], attributes: { health: 2, magicka: 0, stamina: 3 },
    perks: {
      sneak: { stealth: 5, backstab: 1, muffled: 1, lightFoot: 1, silentRoll: 1, silence: 1 },
      lockpicking: { novice: 1, apprentice: 1, quickHands: 1, waxKey: 1, adept: 1, goldenTouch: 1, treasure: 1, expert: 1, locksmith: 1, unbreakable: 1 },
      pickpocket: { lightFingers: 3, nightThief: 1, cutpurse: 1, misdirection: 1, perfectTouch: 1, extraPockets: 1 },
      speech: { haggling: 2, allure: 1, merchant: 1, investor: 1, fence: 1 },
      lightArmor: { agile: 2 },
    },
    route: 'shadow-path', gear: 'Thieves Guild armor, then the Nightingale set.',
  },
  {
    id: 'paladin', name: 'Paladin of Meridia', tagline: 'Draugr, vampires and necromancers beware.', archetype: 'hybrid', race: 'breton',
    description: 'Heavy plate, a mace that ignores armor and Restoration that both heals and burns the undead.',
    focus: ['oneHanded', 'heavyArmor', 'restoration', 'block'], attributes: { health: 3, magicka: 1, stamina: 1 },
    perks: {
      oneHanded: { armsman: 5, stance: 1, savage: 1, boneBreaker: 3 },
      heavyArmor: { juggernaut: 5, wellFitted: 1, tower: 1, matching: 1 },
      restoration: { novice: 1, regeneration: 1, necromage: 1, respite: 1, apprentice: 1, adept: 1, expert: 1, recovery: 2, wardAbsorb: 1, avoidDeath: 1 },
      block: { shieldWall: 2, deflect: 1, elemental: 1 },
    },
    route: 'undead-bane', gear: 'Dawnbreaker or a mace, Spellbreaker, the Lord Stone.',
  },
  {
    id: 'brawler', name: 'Claws of Elsweyr', tagline: 'No weapons. None needed.', archetype: 'warrior', race: 'khajiit',
    description: 'The unarmed build: Khajiit claws, heavy gauntlets through Fists of Steel and a stacked Fortify Unarmed enchantment.',
    focus: ['heavyArmor', 'enchanting', 'smithing', 'sneak'], attributes: { health: 2, magicka: 0, stamina: 1 },
    perks: {
      heavyArmor: { juggernaut: 5, fists: 1, cushioned: 1, conditioning: 1, wellFitted: 1, tower: 1, matching: 1, reflect: 1 },
      enchanting: { enchanter: 5, insightful: 1, corpus: 1, extraEffect: 1 },
      smithing: { steel: 1, dwarven: 1, orcish: 1, ebony: 1, daedric: 1 },
      sneak: { stealth: 2, muffled: 1 },
    },
    route: 'crafting-track', gear: 'Daedric gauntlets, Gloves of the Pugilist to disenchant.',
  },
  {
    id: 'puppeteer', name: 'Puppeteer', tagline: 'Pull the strings, then loose the arrow.', archetype: 'hybrid', race: 'dunmer',
    description: 'An unarmored illusionist thief: Frenzy and Fear set the room against itself, a Bound Bow finishes it from the dark, and staves do the summoning so the perks can go elsewhere. Alchemy pays for everything.',
    focus: ['illusion', 'archery', 'sneak', 'alchemy', 'alteration', 'conjuration'], attributes: { health: 2, magicka: 2, stamina: 1 },
    perks: {
      archery: { overdraw: 5, eagleEye: 1, powerShot: 1, quickShot: 1 },
      sneak: { stealth: 1, backstab: 1, deadlyAim: 1, assassin: 1 },
      illusion: { novice: 1, animage: 1, kindred: 1, quiet: 1, dual: 1, apprentice: 1, adept: 1, expert: 1, hypnotic: 1, terror: 1, rage: 1, masterMind: 1 },
      conjuration: { novice: 1, mysticBinding: 1, soulStealer: 1, apprentice: 1, adept: 1 },
      alteration: { novice: 1, apprentice: 1, mageArmor: 3, magicResist: 3 },
      alchemy: { alchemist: 5, physician: 1, benefactor: 1, poisoner: 1, concentrated: 1, greenThumb: 1 },
      oneHanded: { armsman: 5 },
    },
    route: 'puppeteer-path', gear: 'Bound Bow, enchanted robes, Shrouded Hand Wraps, Sanguine Rose and the Wabbajack.',
    stages: [
      { name: 'Sneak archer', levels: '1–20', plan: 'Wear light armor with no perks in it. Overdraw, Eagle Eye, one point of Stealth, Backstab and Deadly Aim, then Illusion up to Quiet Casting. A few Alchemy perks; sell every potion.' },
      { name: 'Puppeteer', levels: '20–35', plan: 'Mystic Binding and Soul Stealer for the Bound Bow. Take Mage Armor and Magic Resistance, then drop the light armor for robes. Illusion up to Rage. Let staves handle the summons.' },
      { name: 'Assassin', levels: '35+', plan: "Assassin's Blade and all five ranks of Armsman for dagger kills (skip the sword, axe and mace perks: none apply to daggers), Master of the Mind so Illusion works on undead and automatons, then finish Alchemist and take Green Thumb so every potion and poison hits harder. No Pickpocket or Lockpicking perks needed; a backpack or the Steed Stone covers carry weight." },
    ],
  },
]

export function routeToSteps(routeId: string): QuestStep[] {
  const route = ROUTE_BY_ID[routeId]
  if (!route) return []
  return route.steps.map((s, i) => (s.startsWith('!') ? { id: `custom:${routeId}-${i}`, label: s.slice(1) } : { id: s }))
}

/** How many perk points the preset itself spends, before any prerequisites. */
export function presetPerkCount(p: Preset): number {
  return Object.values(p.perks).reduce((n, tree) => n + Object.values(tree ?? {}).reduce((a, b) => a + b, 0), 0)
}

export function buildFromPreset(p: Preset): Build {
  let b = newBuild(p.race, p.name)
  b.id = `preset:${p.id}`
  b.preset = p.id
  b.description = p.description
  for (const [skill, tree] of Object.entries(p.perks)) {
    for (const [perk, rank] of Object.entries(tree ?? {})) {
      for (let i = 0; i < rank; i++) b = addPerkRank(b, `${skill}.${perk}`)
    }
  }
  b = trainToAffordPerks(b, p.focus)
  const points = computeStats(b).attributePoints
  const total = p.attributes.health + p.attributes.magicka + p.attributes.stamina
  const health = Math.round((points * p.attributes.health) / total)
  const magicka = Math.round((points * p.attributes.magicka) / total)
  b.attributes = { health, magicka, stamina: Math.max(0, points - health - magicka) }
  b.quests = routeToSteps(p.route)
  b.updatedAt = 0
  return b
}

export const PRESET_BUILDS: Build[] = PRESETS.map(buildFromPreset)
export const PRESET_BY_ID: Record<string, Preset> = Object.fromEntries(PRESETS.map((p) => [p.id, p]))
