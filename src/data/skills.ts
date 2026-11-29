export type SkillGroup = 'warrior' | 'mage' | 'thief'

export type SkillId =
  | 'smithing' | 'heavyArmor' | 'block' | 'twoHanded' | 'oneHanded' | 'archery'
  | 'lightArmor' | 'sneak' | 'lockpicking' | 'pickpocket' | 'speech' | 'alchemy'
  | 'illusion' | 'conjuration' | 'destruction' | 'restoration' | 'alteration' | 'enchanting'

export interface Perk {
  /** Globally unique: `<skill>.<perk>` */
  id: string
  skill: SkillId
  name: string
  /** Skill level needed for each rank. */
  ranks: number[]
  /** Any one of these perks (first rank) unlocks this one. Empty for the root. */
  requires: string[]
  desc: string
}

export interface Skill {
  id: SkillId
  name: string
  group: SkillGroup
  blurb: string
  perks: Perk[]
}

type Raw = [id: string, name: string, ranks: number[], requires: string[], desc: string]

const five = [0, 20, 40, 60, 80]
const three = [30, 60, 90]

function skill(id: SkillId, name: string, group: SkillGroup, blurb: string, raw: Raw[]): Skill {
  return {
    id, name, group, blurb,
    perks: raw.map(([pid, pname, ranks, requires, desc]) => ({
      id: `${id}.${pid}`, skill: id, name: pname, ranks, requires: requires.map((r) => `${id}.${r}`), desc,
    })),
  }
}

/** Vanilla Skyrim Special Edition perk trees (251 perk points in total). */
export const SKILLS: Skill[] = [
  // ───────────── Warrior ─────────────
  skill('smithing', 'Smithing', 'warrior', 'Forge and temper weapons and armor.', [
    ['steel', 'Steel Smithing', [0], [], 'Forge steel gear; improve it twice as much.'],
    ['elven', 'Elven Smithing', [30], ['steel'], 'Forge elven gear; improve it twice as much.'],
    ['advanced', 'Advanced Armors', [50], ['elven'], 'Forge scaled and plate armor; improve them twice as much.'],
    ['glass', 'Glass Smithing', [70], ['advanced'], 'Forge glass gear; improve it twice as much.'],
    ['arcane', 'Arcane Blacksmith', [60], ['steel'], 'Improve enchanted weapons and armor.'],
    ['dwarven', 'Dwarven Smithing', [30], ['steel'], 'Forge dwarven gear; improve it twice as much.'],
    ['orcish', 'Orcish Smithing', [50], ['dwarven'], 'Forge orcish gear; improve it twice as much.'],
    ['ebony', 'Ebony Smithing', [80], ['orcish'], 'Forge ebony gear; improve it twice as much.'],
    ['daedric', 'Daedric Smithing', [90], ['ebony'], 'Forge daedric gear; improve it twice as much.'],
    ['dragon', 'Dragon Armor', [100], ['glass', 'daedric'], 'Forge dragon armor and weapons; improve them twice as much.'],
  ]),
  skill('heavyArmor', 'Heavy Armor', 'warrior', 'Wear iron, steel, ebony and daedric plate effectively.', [
    ['juggernaut', 'Juggernaut', five, [], 'Heavy armor rating +20% per rank (up to +100%).'],
    ['fists', 'Fists of Steel', [30], ['juggernaut'], 'Unarmed attacks with heavy gauntlets add their base armor rating as damage.'],
    ['cushioned', 'Cushioned', [50], ['fists'], 'Half fall damage in a full heavy set.'],
    ['conditioning', 'Conditioning', [70], ['cushioned'], 'Worn heavy armor weighs nothing and does not slow you.'],
    ['wellFitted', 'Well Fitted', [30], ['juggernaut'], '+25% armor in a full heavy set (head, chest, hands, feet).'],
    ['tower', 'Tower of Strength', [50], ['wellFitted'], '50% less stagger in heavy armor.'],
    ['matching', 'Matching Set', [70], ['tower'], '+25% armor when the heavy set is all one material.'],
    ['reflect', 'Reflect Blows', [100], ['matching'], '10% chance to reflect melee damage in a full heavy set.'],
  ]),
  skill('block', 'Block', 'warrior', 'Stop blows with a shield or weapon.', [
    ['shieldWall', 'Shield Wall', five, [], 'Blocking is 20% more effective, +5% per further rank (up to 40%).'],
    ['deflect', 'Deflect Arrows', [30], ['shieldWall'], 'Arrows that hit a raised shield do no damage.'],
    ['elemental', 'Elemental Protection', [50], ['deflect'], 'Blocking with a shield halves fire, frost and shock damage.'],
    ['runner', 'Block Runner', [70], ['elemental'], 'Move at full speed with a shield raised.'],
    ['powerBash', 'Power Bash', [30], ['shieldWall'], 'Hold bash for a stronger power bash.'],
    ['deadlyBash', 'Deadly Bash', [50], ['powerBash'], 'Bashing does five times the damage.'],
    ['disarming', 'Disarming Bash', [70], ['deadlyBash'], 'Power bashes have a chance to disarm.'],
    ['reflexes', 'Quick Reflexes', [30], ['shieldWall'], 'Time slows when you block during an enemy power attack.'],
    ['charge', 'Shield Charge', [100], ['runner', 'disarming'], 'Sprinting with a raised shield knocks down most targets.'],
  ]),
  skill('twoHanded', 'Two-Handed', 'warrior', 'Greatswords, battleaxes and warhammers.', [
    ['barbarian', 'Barbarian', five, [], 'Two-handed weapons deal +20% damage per rank (up to double).'],
    ['stance', "Champion's Stance", [20], ['barbarian'], 'Two-handed power attacks cost 25% less stamina.'],
    ['limbsplitter', 'Limbsplitter', three, ['barbarian'], 'Battleaxes cause bleeding damage; more per rank.'],
    ['deepWounds', 'Deep Wounds', three, ['barbarian'], 'Greatswords get +10/15/20% critical chance.'],
    ['skullcrusher', 'Skull Crusher', three, ['barbarian'], 'Warhammers ignore 25/50/75% of armor.'],
    ['devastating', 'Devastating Blow', [50], ['stance'], 'Standing power attacks do +25% damage with a chance to decapitate.'],
    ['greatCharge', 'Great Critical Charge', [50], ['stance'], 'Sprinting power attack that deals a double-damage critical.'],
    ['sweep', 'Sweep', [70], ['devastating', 'greatCharge'], 'Sideways power attacks hit every target in front of you.'],
    ['warmaster', 'Warmaster', [100], ['sweep'], 'Backwards power attacks have a 25% chance to paralyze.'],
  ]),
  skill('oneHanded', 'One-Handed', 'warrior', 'Swords, war axes, maces and daggers.', [
    ['armsman', 'Armsman', five, [], 'One-handed weapons deal +20% damage per rank (up to double).'],
    ['stance', 'Fighting Stance', [20], ['armsman'], 'One-handed power attacks cost 25% less stamina.'],
    ['hackSlash', 'Hack and Slash', three, ['armsman'], 'War axes cause bleeding damage; more per rank.'],
    ['boneBreaker', 'Bone Breaker', three, ['armsman'], 'Maces ignore 25/50/75% of armor.'],
    ['bladesman', 'Bladesman', three, ['armsman'], 'Swords get +10/15/20% critical chance.'],
    ['dualFlurry', 'Dual Flurry', [30, 50], ['armsman'], 'Dual-wield attacks are 20/35% faster.'],
    ['dualSavagery', 'Dual Savagery', [70], ['dualFlurry'], 'Dual-wield power attacks do +50% damage.'],
    ['savage', 'Savage Strike', [50], ['stance'], 'Standing power attacks do +25% damage with a chance to decapitate.'],
    ['critCharge', 'Critical Charge', [50], ['stance'], 'Sprinting power attack that deals a double-damage critical.'],
    ['paralyzing', 'Paralyzing Strike', [100], ['savage', 'critCharge'], 'Backwards power attacks have a 25% chance to paralyze.'],
  ]),
  skill('archery', 'Archery', 'warrior', 'Bows and crossbows.', [
    ['overdraw', 'Overdraw', five, [], 'Bows deal +20% damage per rank (up to double).'],
    ['eagleEye', 'Eagle Eye', [30], ['overdraw'], 'Hold block while aiming to zoom in.'],
    ['steadyHand', 'Steady Hand', [40, 60], ['eagleEye'], 'Zooming slows time by 25/50%.'],
    ['powerShot', 'Power Shot', [50], ['eagleEye'], 'Arrows stagger all but the largest foes half the time.'],
    ['quickShot', 'Quick Shot', [70], ['powerShot'], 'Draw a bow 30% faster.'],
    ['criticalShot', 'Critical Shot', three, ['overdraw'], '10/15/20% chance of a critical hit, with more critical damage per rank.'],
    ['hunters', "Hunter's Discipline", [50], ['criticalShot'], 'Recover twice as many arrows from bodies.'],
    ['ranger', 'Ranger', [60], ['hunters'], 'Move faster with a drawn bow.'],
    ['bullseye', 'Bullseye', [100], ['quickShot', 'ranger'], '15% chance to paralyze the target for a few seconds.'],
  ]),

  // ───────────── Thief ─────────────
  skill('lightArmor', 'Light Armor', 'thief', 'Hide, leather, elven and glass armor.', [
    ['agile', 'Agile Defender', five, [], 'Light armor rating +20% per rank (up to +100%).'],
    ['customFit', 'Custom Fit', [30], ['agile'], '+25% armor in a full light set.'],
    ['unhindered', 'Unhindered', [50], ['customFit'], 'Worn light armor weighs nothing and does not slow you.'],
    ['windWalker', 'Wind Walker', [60], ['unhindered'], 'Stamina regenerates 50% faster in a full light set.'],
    ['matching', 'Matching Set', [70], ['customFit'], '+25% armor when the light set is all one material.'],
    ['deft', 'Deft Movement', [100], ['windWalker', 'matching'], '10% chance to avoid all melee damage in a full light set.'],
  ]),
  skill('sneak', 'Sneak', 'thief', 'Move unseen and strike from the shadows.', [
    ['stealth', 'Stealth', five, [], 'You are 20% harder to detect when sneaking, +5% per further rank.'],
    ['backstab', 'Backstab', [30], ['stealth'], 'One-handed sneak attacks do six times damage.'],
    ['deadlyAim', 'Deadly Aim', [40], ['backstab'], 'Bow sneak attacks do three times damage.'],
    ['assassin', "Assassin's Blade", [50], ['deadlyAim'], 'Dagger sneak attacks do fifteen times damage.'],
    ['muffled', 'Muffled Movement', [30], ['stealth'], 'Armor makes 50% less noise.'],
    ['lightFoot', 'Light Foot', [40], ['muffled'], 'You no longer trigger pressure plates.'],
    ['silentRoll', 'Silent Roll', [50], ['lightFoot'], 'Sprinting while sneaking performs a silent roll.'],
    ['silence', 'Silence', [70], ['silentRoll'], 'Walking and running no longer affect detection.'],
    ['shadowWarrior', 'Shadow Warrior', [100], ['silence'], 'Crouching mid-fight makes enemies briefly lose track of you.'],
  ]),
  skill('lockpicking', 'Lockpicking', 'thief', 'Open locked doors and chests.', [
    ['novice', 'Novice Locks', [0], [], 'Novice locks are much easier to pick.'],
    ['apprentice', 'Apprentice Locks', [25], ['novice'], 'Apprentice locks are much easier to pick.'],
    ['quickHands', 'Quick Hands', [40], ['apprentice'], 'Pick locks without being noticed.'],
    ['waxKey', 'Wax Key', [50], ['quickHands'], 'Picking a lock gives you a copy of its key, if it has one.'],
    ['adept', 'Adept Locks', [50], ['apprentice'], 'Adept locks are much easier to pick.'],
    ['goldenTouch', 'Golden Touch', [60], ['adept'], 'Find more gold in chests.'],
    ['treasure', 'Treasure Hunter', [70], ['goldenTouch'], '50% better chance of special treasure.'],
    ['expert', 'Expert Locks', [75], ['adept'], 'Expert locks are much easier to pick.'],
    ['locksmith', 'Locksmith', [80], ['expert'], 'The pick starts closer to the opening position.'],
    ['unbreakable', 'Unbreakable', [100], ['locksmith'], 'Lockpicks never break.'],
    ['master', 'Master Locks', [100], ['expert'], 'Master locks are much easier to pick.'],
  ]),
  skill('pickpocket', 'Pickpocket', 'thief', 'Lift (or plant) items unnoticed.', [
    ['lightFingers', 'Light Fingers', five, [], 'Pickpocketing bonus +20% per rank.'],
    ['nightThief', 'Night Thief', [30], ['lightFingers'], '+25% chance to pickpocket a sleeping target.'],
    ['poisoned', 'Poisoned', [40], ['nightThief'], 'Silently harm enemies by planting poison in their pockets.'],
    ['cutpurse', 'Cutpurse', [40], ['nightThief'], 'Pickpocketing gold is 50% easier.'],
    ['keymaster', 'Keymaster', [60], ['cutpurse'], 'Pickpocketing keys almost always works.'],
    ['misdirection', 'Misdirection', [70], ['cutpurse'], 'Pickpocket equipped weapons.'],
    ['perfectTouch', 'Perfect Touch', [100], ['misdirection'], 'Pickpocket equipped items.'],
    ['extraPockets', 'Extra Pockets', [50], ['nightThief'], 'Carry weight +100.'],
  ]),
  skill('speech', 'Speech', 'thief', 'Barter, persuade, bribe and intimidate.', [
    ['haggling', 'Haggling', five, [], 'Buying and selling prices 10% better, +5% per further rank.'],
    ['allure', 'Allure', [30], ['haggling'], '10% better prices with the opposite sex.'],
    ['merchant', 'Merchant', [50], ['allure'], 'Sell any type of item to any kind of merchant.'],
    ['investor', 'Investor', [70], ['merchant'], 'Invest 500 gold in a shop to raise its available gold for good.'],
    ['fence', 'Fence', [90], ['investor'], 'Barter stolen goods with any merchant you have invested in.'],
    ['masterTrader', 'Master Trader', [100], ['fence'], 'Every merchant in the world gains 1000 gold for bartering.'],
    ['bribery', 'Bribery', [30], ['haggling'], 'Bribe guards to ignore crimes.'],
    ['persuasion', 'Persuasion', [50], ['bribery'], 'Persuasion attempts are 30% easier.'],
    ['intimidation', 'Intimidation', [70], ['persuasion'], 'Intimidation is twice as successful.'],
  ]),
  skill('alchemy', 'Alchemy', 'thief', 'Brew potions and poisons.', [
    ['alchemist', 'Alchemist', five, [], 'Potions and poisons you make are 20% stronger per rank.'],
    ['physician', 'Physician', [20], ['alchemist'], 'Potions you mix that restore Health, Magicka or Stamina are 25% stronger.'],
    ['poisoner', 'Poisoner', [30], ['physician'], 'Poisons you mix are 25% more effective.'],
    ['concentrated', 'Concentrated Poison', [60], ['poisoner'], 'Poisons applied to weapons last for twice as many hits.'],
    ['greenThumb', 'Green Thumb', [70], ['concentrated'], 'Harvest two ingredients from most plants.'],
    ['benefactor', 'Benefactor', [30], ['physician'], 'Potions you mix with beneficial effects are 25% stronger.'],
    ['experimenter', 'Experimenter', [50, 70, 90], ['benefactor'], 'Eating an ingredient reveals its first two, three, then all four effects.'],
    ['snakeblood', 'Snakeblood', [80], ['concentrated', 'experimenter'], '50% resistance to all poisons.'],
    ['purity', 'Purity', [100], ['snakeblood'], 'Potions lose negative effects and poisons lose positive ones.'],
  ]),

  // ───────────── Mage ─────────────
  skill('illusion', 'Illusion', 'mage', 'Bend the minds of your enemies.', [
    ['novice', 'Novice Illusion', [0], [], 'Novice Illusion spells cost half magicka.'],
    ['animage', 'Animage', [20], ['novice'], 'Illusion spells work on higher-level animals.'],
    ['kindred', 'Kindred Mage', [40], ['animage'], 'Illusion spells work on higher-level people.'],
    ['quiet', 'Quiet Casting', [50], ['kindred'], 'All spells you cast from any school are silent.'],
    ['dual', 'Illusion Dual Casting', [20], ['novice'], 'Dual casting an Illusion spell overcharges it into a stronger version.'],
    ['apprentice', 'Apprentice Illusion', [25], ['novice'], 'Apprentice Illusion spells cost half magicka.'],
    ['adept', 'Adept Illusion', [50], ['apprentice'], 'Adept Illusion spells cost half magicka.'],
    ['expert', 'Expert Illusion', [75], ['adept'], 'Expert Illusion spells cost half magicka.'],
    ['master', 'Master Illusion', [100], ['expert'], 'Master Illusion spells cost half magicka.'],
    ['hypnotic', 'Hypnotic Gaze', [30], ['novice'], 'Calm spells work on higher-level opponents.'],
    ['terror', 'Aspect of Terror', [50], ['hypnotic'], 'Fear spells work on higher-level opponents.'],
    ['rage', 'Rage', [70], ['terror'], 'Frenzy spells work on higher-level opponents.'],
    ['masterMind', 'Master of the Mind', [90], ['quiet', 'rage'], 'Illusion spells work on undead, daedra and automatons.'],
  ]),
  skill('conjuration', 'Conjuration', 'mage', 'Raise the dead and summon creatures and weapons.', [
    ['novice', 'Novice Conjuration', [0], [], 'Novice Conjuration spells cost half magicka.'],
    ['mysticBinding', 'Mystic Binding', [20], ['novice'], 'Bound weapons do more damage.'],
    ['soulStealer', 'Soul Stealer', [30], ['mysticBinding'], 'Bound weapons cast Soul Trap on targets.'],
    ['oblivionBinding', 'Oblivion Binding', [50], ['soulStealer'], 'Bound weapons banish summoned creatures and turn raised ones.'],
    ['necromancy', 'Necromancy', [40], ['novice'], 'Reanimated undead last much longer.'],
    ['darkSouls', 'Dark Souls', [70], ['necromancy'], 'Reanimated undead have 100 more health.'],
    ['dual', 'Conjuration Dual Casting', [20], ['novice'], 'Dual casting a Conjuration spell makes it last longer.'],
    ['apprentice', 'Apprentice Conjuration', [25], ['novice'], 'Apprentice Conjuration spells cost half magicka.'],
    ['adept', 'Adept Conjuration', [50], ['apprentice'], 'Adept Conjuration spells cost half magicka.'],
    ['expert', 'Expert Conjuration', [75], ['adept'], 'Expert Conjuration spells cost half magicka.'],
    ['master', 'Master Conjuration', [100], ['expert'], 'Master Conjuration spells cost half magicka.'],
    ['summoner', 'Summoner', [30, 70], ['novice'], 'Summon atronachs and raise undead two, then three times as far away.'],
    ['atromancy', 'Atromancy', [40], ['summoner'], 'Conjured atronachs last twice as long.'],
    ['elementalPotency', 'Elemental Potency', [80], ['atromancy'], 'Conjured atronachs are 50% more powerful.'],
    ['twinSouls', 'Twin Souls', [100], ['darkSouls', 'elementalPotency'], 'Keep two atronachs or reanimated zombies at once.'],
  ]),
  skill('destruction', 'Destruction', 'mage', 'Fire, frost and shock.', [
    ['novice', 'Novice Destruction', [0], [], 'Novice Destruction spells cost half magicka.'],
    ['flames', 'Augmented Flames', [30, 60], ['novice'], 'Fire spells do 25/50% more damage.'],
    ['intenseFlames', 'Intense Flames', [50], ['flames'], 'Fire damage makes low-health targets flee.'],
    ['frost', 'Augmented Frost', [30, 60], ['novice'], 'Frost spells do 25/50% more damage.'],
    ['deepFreeze', 'Deep Freeze', [60], ['frost'], 'Frost damage paralyzes low-health targets.'],
    ['shock', 'Augmented Shock', [30, 60], ['novice'], 'Shock spells do 25/50% more damage.'],
    ['disintegrate', 'Disintegrate', [70], ['shock'], 'Shock damage disintegrates low-health targets.'],
    ['apprentice', 'Apprentice Destruction', [25], ['novice'], 'Apprentice Destruction spells cost half magicka.'],
    ['runeMaster', 'Rune Master', [40], ['apprentice'], 'Place runes five times farther away.'],
    ['adept', 'Adept Destruction', [50], ['apprentice'], 'Adept Destruction spells cost half magicka.'],
    ['expert', 'Expert Destruction', [75], ['adept'], 'Expert Destruction spells cost half magicka.'],
    ['master', 'Master Destruction', [100], ['expert'], 'Master Destruction spells cost half magicka.'],
    ['dual', 'Destruction Dual Casting', [20], ['novice'], 'Dual casting a Destruction spell overcharges it into a stronger version.'],
    ['impact', 'Impact', [40], ['dual'], 'Most dual-cast destruction spells stagger the target.'],
  ]),
  skill('restoration', 'Restoration', 'mage', 'Healing, wards and turning the undead.', [
    ['novice', 'Novice Restoration', [0], [], 'Novice Restoration spells cost half magicka.'],
    ['regeneration', 'Regeneration', [20], ['novice'], 'Healing spells cure 50% more.'],
    ['necromage', 'Necromage', [70], ['regeneration'], 'All spells are more effective against undead.'],
    ['respite', 'Respite', [40], ['novice'], 'Healing spells also restore stamina.'],
    ['apprentice', 'Apprentice Restoration', [25], ['novice'], 'Apprentice Restoration spells cost half magicka.'],
    ['adept', 'Adept Restoration', [50], ['apprentice'], 'Adept Restoration spells cost half magicka.'],
    ['expert', 'Expert Restoration', [75], ['adept'], 'Expert Restoration spells cost half magicka.'],
    ['master', 'Master Restoration', [100], ['expert'], 'Master Restoration spells cost half magicka.'],
    ['dual', 'Restoration Dual Casting', [20], ['novice'], 'Dual casting a Restoration spell overcharges it into a stronger version.'],
    ['recovery', 'Recovery', [30, 60], ['novice'], 'Magicka regenerates 25/50% faster.'],
    ['avoidDeath', 'Avoid Death', [90], ['recovery'], 'Once a day, heal 250 points automatically when health drops below 10%.'],
    ['wardAbsorb', 'Ward Absorb', [60], ['novice'], 'Wards recharge your magicka when hit by spells.'],
  ]),
  skill('alteration', 'Alteration', 'mage', 'Reshape the physical world: armor spells, paralysis, light.', [
    ['novice', 'Novice Alteration', [0], [], 'Novice Alteration spells cost half magicka.'],
    ['dual', 'Alteration Dual Casting', [20], ['novice'], 'Dual casting an Alteration spell overcharges it into a stronger version.'],
    ['apprentice', 'Apprentice Alteration', [25], ['novice'], 'Apprentice Alteration spells cost half magicka.'],
    ['mageArmor', 'Mage Armor', [30, 50, 70], ['apprentice'], 'Flesh spells are 2×, 2.5×, then 3× as strong when wearing no armor.'],
    ['magicResist', 'Magic Resistance', [30, 50, 70], ['apprentice'], 'Blocks 10/20/30% of a spell’s effects.'],
    ['adept', 'Adept Alteration', [50], ['apprentice'], 'Adept Alteration spells cost half magicka.'],
    ['stability', 'Stability', [70], ['adept'], 'Alteration spells last longer.'],
    ['expert', 'Expert Alteration', [75], ['adept'], 'Expert Alteration spells cost half magicka.'],
    ['atronach', 'Atronach', [100], ['expert'], 'Absorb 30% of the magicka of any spell that hits you.'],
    ['master', 'Master Alteration', [100], ['expert'], 'Master Alteration spells cost half magicka.'],
  ]),
  skill('enchanting', 'Enchanting', 'mage', 'Bind magical effects to weapons and armor.', [
    ['enchanter', 'Enchanter', five, [], 'New enchantments are 20% stronger per rank (up to double).'],
    ['fire', 'Fire Enchanter', [30], ['enchanter'], 'Fire enchantments on weapons and armor are 25% stronger.'],
    ['frost', 'Frost Enchanter', [40], ['fire'], 'Frost enchantments on weapons and armor are 25% stronger.'],
    ['storm', 'Storm Enchanter', [50], ['frost'], 'Shock enchantments on weapons and armor are 25% stronger.'],
    ['insightful', 'Insightful Enchanter', [50], ['enchanter'], 'Skill enchantments on armor are 25% stronger.'],
    ['corpus', 'Corpus Enchanter', [70], ['insightful'], 'Health, Magicka and Stamina enchantments on armor are 25% stronger.'],
    ['soulSqueezer', 'Soul Squeezer', [20], ['enchanter'], 'Soul gems give extra magicka when recharging.'],
    ['soulSiphon', 'Soul Siphon', [40], ['soulSqueezer'], 'Death blows to creatures trap 5% of the soul to recharge the weapon.'],
    ['extraEffect', 'Extra Effect', [100], ['storm', 'corpus'], 'Put two enchantments on the same item.'],
  ]),
]

export const SKILL_IDS = SKILLS.map((s) => s.id)
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s])) as Record<SkillId, Skill>
export const PERK_BY_ID: Record<string, Perk> = Object.fromEntries(SKILLS.flatMap((s) => s.perks).map((p) => [p.id, p]))

export const GROUPS: { id: SkillGroup; name: string; stone: string }[] = [
  { id: 'warrior', name: 'Warrior', stone: 'The Warrior' },
  { id: 'mage', name: 'Mage', stone: 'The Mage' },
  { id: 'thief', name: 'Thief', stone: 'The Thief' },
]
