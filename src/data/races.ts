import type { SkillId } from './skills'

export type RaceId =
  | 'altmer' | 'argonian' | 'bosmer' | 'breton' | 'dunmer' | 'imperial' | 'khajiit' | 'nord' | 'orc' | 'redguard'

export interface Race {
  id: RaceId
  name: string
  /** +10 skill */
  major: SkillId
  /** +5 skills */
  minor: SkillId[]
  power: string
  passive: string
  bonusMagicka?: number
}

export const BASE_SKILL = 15

export const RACES: Race[] = [
  { id: 'altmer', name: 'High Elf', major: 'illusion', minor: ['alteration', 'conjuration', 'destruction', 'enchanting', 'restoration'], power: 'Highborn: regenerate magicka much faster for 60s, once a day.', passive: '+50 Magicka.', bonusMagicka: 50 },
  { id: 'argonian', name: 'Argonian', major: 'lockpicking', minor: ['alteration', 'lightArmor', 'pickpocket', 'restoration', 'sneak'], power: 'Histskin: recover health ten times faster for 60s, once a day.', passive: 'Resist disease 50%, water breathing.' },
  { id: 'bosmer', name: 'Wood Elf', major: 'archery', minor: ['alchemy', 'lightArmor', 'lockpicking', 'pickpocket', 'sneak'], power: 'Command Animal: make an animal an ally for 60s, once a day.', passive: 'Resist disease and poison 50%.' },
  { id: 'breton', name: 'Breton', major: 'conjuration', minor: ['alchemy', 'alteration', 'illusion', 'restoration', 'speech'], power: 'Dragonskin: absorb 50% of magicka from hostile spells for 60s, once a day.', passive: 'Resist magic 25%.' },
  { id: 'dunmer', name: 'Dark Elf', major: 'destruction', minor: ['alchemy', 'alteration', 'illusion', 'lightArmor', 'sneak'], power: 'Ancestor’s Wrath: nearby enemies take fire damage for 60s, once a day.', passive: 'Resist fire 50%.' },
  { id: 'imperial', name: 'Imperial', major: 'restoration', minor: ['block', 'destruction', 'enchanting', 'heavyArmor', 'oneHanded'], power: 'Voice of the Emperor: calm nearby people for 60s, once a day.', passive: 'Imperial Luck: find a little more gold.' },
  { id: 'khajiit', name: 'Khajiit', major: 'sneak', minor: ['alchemy', 'archery', 'lockpicking', 'oneHanded', 'pickpocket'], power: 'Night Eye: see in the dark, at will.', passive: 'Claws: stronger unarmed attacks.' },
  { id: 'nord', name: 'Nord', major: 'twoHanded', minor: ['block', 'lightArmor', 'oneHanded', 'smithing', 'speech'], power: 'Battle Cry: nearby enemies flee for 30s, once a day.', passive: 'Resist frost 50%.' },
  { id: 'orc', name: 'Orc', major: 'heavyArmor', minor: ['block', 'enchanting', 'oneHanded', 'smithing', 'twoHanded'], power: 'Berserker Rage: take half damage and deal double for 60s, once a day.', passive: 'Welcome in Orc strongholds.' },
  { id: 'redguard', name: 'Redguard', major: 'oneHanded', minor: ['alteration', 'archery', 'block', 'destruction', 'smithing'], power: 'Adrenaline Rush: regenerate stamina ten times faster for 60s, once a day.', passive: 'Resist poison 50%.' },
]

export const RACE_BY_ID = Object.fromEntries(RACES.map((r) => [r.id, r])) as Record<RaceId, Race>
