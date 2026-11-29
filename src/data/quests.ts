export type QuestLine =
  | 'Main Quest' | 'Companions' | 'College of Winterhold' | 'Thieves Guild' | 'Dark Brotherhood'
  | 'Daedric' | 'Side Quest' | 'Dawnguard' | 'Dragonborn' | 'Civil War' | 'Standing Stone'

export interface Quest {
  id: string
  name: string
  line: QuestLine
  where: string
  /** Why a build would route through it. */
  why: string
  minLevel?: number
}

const q = (id: string, name: string, line: QuestLine, where: string, why: string, minLevel?: number): Quest => ({ id, name, line, where, why, minLevel })

export const QUESTS: Quest[] = [
  // Main quest
  q('unbound', 'Unbound', 'Main Quest', 'Helgen', 'The opening. Pick Hadvar or Ralof; both lead to Riverwood.'),
  q('before-the-storm', 'Before the Storm', 'Main Quest', 'Riverwood → Whiterun', 'Gets you into Dragonsreach and introduces Farengar.'),
  q('golden-claw', 'The Golden Claw', 'Side Quest', 'Riverwood', 'Pick it up at the Riverwood Trader; it finishes inside Bleak Falls Barrow.'),
  q('bleak-falls-barrow', 'Bleak Falls Barrow', 'Main Quest', 'Bleak Falls Barrow', 'First word of Unrelenting Force and the Dragonstone.'),
  q('dragon-rising', 'Dragon Rising', 'Main Quest', 'Western Watchtower', 'First dragon soul. Makes you Thane of Whiterun and starts dragons appearing in the world.'),
  q('way-of-the-voice', 'The Way of the Voice', 'Main Quest', 'High Hrothgar', 'More of Unrelenting Force plus Whirlwind Sprint from the Greybeards.'),
  q('horn-of-jurgen', 'The Horn of Jurgen Windcaller', 'Main Quest', 'Ustengrav', 'Completes Unrelenting Force and leads to Delphine.'),
  q('blade-in-the-dark', 'A Blade in the Dark', 'Main Quest', 'Kynesgrove', 'Your first named dragon fight.'),
  q('diplomatic-immunity', 'Diplomatic Immunity', 'Main Quest', 'Thalmor Embassy', 'Stash gear with Malborn before the party; stealth or a strong weapon helps.'),
  q('cornered-rat', 'A Cornered Rat', 'Main Quest', 'Riften', 'Takes you through the Ratway, right past the Thieves Guild.'),
  q('alduins-wall', "Alduin's Wall", 'Main Quest', 'Sky Haven Temple', 'Opens the Blades base and their follower recruitment.'),
  q('throat-of-the-world', 'The Throat of the World', 'Main Quest', 'High Hrothgar', 'Meet Paarthurnax; learn Clear Skies.'),
  q('elder-knowledge', 'Elder Knowledge', 'Main Quest', 'Alftand → Blackreach', 'Fetch the Elder Scroll. Pairs with Discerning the Transmundane.'),
  q('alduins-bane', "Alduin's Bane", 'Main Quest', 'Throat of the World', 'Learn Dragonrend.'),
  q('the-fallen', 'The Fallen', 'Main Quest', 'Dragonsreach', 'Trap a dragon; learn Call Dragon.'),
  q('dragonslayer', 'Dragonslayer', 'Main Quest', 'Sovngarde', 'The finale.'),

  // Companions
  q('take-up-arms', 'Take Up Arms', 'Companions', 'Jorrvaskr, Whiterun', 'Join the Companions: warrior trainers under one roof and Skyforge steel from Eorlund.'),
  q('proving-honor', 'Proving Honor', 'Companions', "Dustman's Cairn", 'Your trial; ends with a Skyforge steel weapon and a word of Fire Breath.'),
  q('the-silver-hand', 'The Silver Hand', 'Companions', 'Gallows Rock', 'Become a werewolf (optional for the story to continue, but it is how the quest proceeds).'),
  q('glory-of-the-dead', 'Glory of the Dead', 'Companions', "Ysgramor's Tomb", 'Ends the questline; you become Harbinger.'),

  // College
  q('first-lessons', 'First Lessons', 'College of Winterhold', 'Winterhold', 'Join the College: spell vendors and trainers for every school.'),
  q('under-saarthal', 'Under Saarthal', 'College of Winterhold', 'Saarthal', 'Kicks off the College story; also holds a Gauldur Amulet fragment.'),
  q('hitting-the-books', 'Hitting the Books', 'College of Winterhold', 'Fellglow Keep', 'A mage-heavy dungeon; good Destruction and Restoration practice.'),
  q('staff-of-magnus', 'The Staff of Magnus', 'College of Winterhold', 'Labyrinthian', 'Long dungeon ending with the Staff of Magnus.'),
  q('eye-of-magnus', 'The Eye of Magnus', 'College of Winterhold', 'Winterhold', "Become Arch-Mage; the Archmage's Robes cut all spell costs."),

  // Thieves Guild
  q('chance-arrangement', 'A Chance Arrangement', 'Thieves Guild', 'Riften market', 'Brynjolf’s test. Leads straight into joining the guild and its fences.'),
  q('loud-and-clear', 'Loud and Clear', 'Thieves Guild', 'Goldenglow Estate', 'First real guild job; unlocks the Thieves Guild armor.'),
  q('speaking-with-silence', 'Speaking With Silence', 'Thieves Guild', 'Snow Veil Sanctum', 'The questline turns here.'),
  q('trinity-restored', 'Trinity Restored', 'Thieves Guild', 'Nightingale Hall', 'Nightingale armor set.'),
  q('darkness-returns', 'Darkness Returns', 'Thieves Guild', 'Twilight Sepulcher', 'Returning the Skeleton Key ends it; until you do, it is an unbreakable lockpick.'),

  // Dark Brotherhood
  q('innocence-lost', 'Innocence Lost', 'Dark Brotherhood', 'Windhelm → Riften', 'Aventus Aretino’s request; the way into the Brotherhood.'),
  q('with-friends-like-these', 'With Friends Like These…', 'Dark Brotherhood', 'Abandoned Shack', 'Sleep after Innocence Lost to trigger it.'),
  q('sanctuary', 'Sanctuary', 'Dark Brotherhood', 'Falkreath Sanctuary', 'Join up; Shrouded armor with a sneak-attack bonus on the gloves.'),
  q('cure-for-madness', 'The Cure for Madness', 'Dark Brotherhood', 'Dawnstar Sanctuary', 'Shadowmere, a horse that does not stay dead.'),
  q('hail-sithis', 'Hail Sithis!', 'Dark Brotherhood', 'The Katariah, Solitude', 'The finale and a very large payout.'),

  // Daedric
  q('black-star', 'The Black Star', 'Daedric', 'Shrine of Azura', 'A soul gem that never breaks. The Black Star version holds human souls.'),
  q('cursed-tribe', 'The Cursed Tribe', 'Daedric', 'Largashbur', 'Volendrung, a stamina-draining warhammer.', 9),
  q('daedras-best-friend', "A Daedra's Best Friend", 'Daedric', 'Falkreath', 'Masque of Clavicus Vile: better prices and Speech.', 10),
  q('only-cure', 'The Only Cure', 'Daedric', 'Shrine of Peryite', 'Spellbreaker, a shield that wards against spells while blocking.', 10),
  q('break-of-dawn', 'The Break of Dawn', 'Daedric', 'Statue to Meridia', 'Dawnbreaker, the undead-burning sword.', 12),
  q('night-to-remember', 'A Night to Remember', 'Daedric', 'Any inn', 'Sanguine Rose, a staff that summons a Dremora.', 14),
  q('discerning-transmundane', 'Discerning the Transmundane', 'Daedric', "Septimus Signus's Outpost", 'Oghma Infinium: +5 to all six skills of one path. The second half needs level 15.', 15),
  q('pieces-of-the-past', 'Pieces of the Past', 'Daedric', 'Dawnstar', "Mehrunes' Razor, a dagger with a small instant-kill chance.", 20),
  q('whispering-door', 'The Whispering Door', 'Daedric', 'Dragonsreach', 'The Ebony Blade. Needs Dragon Rising finished.', 20),
  q('boethiahs-calling', "Boethiah's Calling", 'Daedric', 'Sacellum of Boethiah', 'Ebony Mail: muffle plus a poison cloak while sneaking.', 30),
  q('ill-met-by-moonlight', 'Ill Met by Moonlight', 'Daedric', 'Falkreath jail', "Savior's Hide or the Ring of Hircine."),
  q('mind-of-madness', 'The Mind of Madness', 'Daedric', 'Solitude', 'The Wabbajack.'),
  q('house-of-horrors', 'The House of Horrors', 'Daedric', 'Markarth', 'Mace of Molag Bal: drains stamina and magicka, soul traps.'),
  q('waking-nightmare', 'Waking Nightmare', 'Daedric', 'Dawnstar', 'Skull of Corruption, or spare Erandur and keep him as a follower.'),

  // Side quests
  q('book-of-love', 'The Book of Love', 'Side Quest', 'Temple of Mara, Riften', 'Agent of Mara: a permanent 15% magic resistance, no combat needed.'),
  q('unfathomable-depths', 'Unfathomable Depths', 'Side Quest', 'Riften docks → Avanchnzel', 'Ancient Knowledge: stronger Dwarven armor and faster Smithing gains.', 14),
  q('forbidden-legend', 'Forbidden Legend', 'Side Quest', 'Reachwater Rock', 'Gauldur Amulet: +30 Health, Magicka and Stamina.'),
  q('lost-to-the-ages', 'Lost to the Ages', 'Dawnguard', 'Arkngthamz', 'The Aetherial Crown lets you hold two standing stones at once.'),

  // Dawnguard
  q('dawnguard', 'Dawnguard', 'Dawnguard', 'Fort Dawnguard', 'Join up and get a crossbow.', 10),
  q('awakening', 'Awakening', 'Dawnguard', 'Dimhollow Crypt', 'Meet Serana, one of the best followers for mages and archers.'),
  q('bloodline', 'Bloodline', 'Dawnguard', 'Castle Volkihar', 'Choose: stay with the Dawnguard or become a Vampire Lord.'),
  q('touching-the-sky', 'Touching the Sky', 'Dawnguard', 'Forgotten Vale', "Auriel's Bow."),
  q('kindred-judgment', 'Kindred Judgment', 'Dawnguard', 'Castle Volkihar', 'The finale.'),

  // Dragonborn
  q('dragonborn', 'Dragonborn', 'Dragonborn', 'Windhelm docks → Raven Rock', 'Sail to Solstheim once the cultists find you.'),
  q('temple-of-miraak', 'The Temple of Miraak', 'Dragonborn', 'Solstheim', 'First Black Book and the Dragon Aspect shout.'),
  q('fate-of-the-skaal', 'The Fate of the Skaal', 'Dragonborn', 'Skaal Village', 'Bend Will; frees the stones of Solstheim.'),
  q('gardener-of-men', 'The Gardener of Men', 'Dragonborn', 'Tel Mithryn → Nchardak', 'Epistolary Acumen and its choice of shout powers.'),
  q('summit-of-apocrypha', 'At the Summit of Apocrypha', 'Dragonborn', 'Apocrypha', 'Afterwards you can spend dragon souls to refund a whole perk tree.'),

  // Civil war
  q('joining-the-legion', 'Joining the Legion', 'Civil War', 'Castle Dour, Solitude', 'Sign up with the Imperials.'),
  q('joining-the-stormcloaks', 'Joining the Stormcloaks', 'Civil War', 'Palace of the Kings, Windhelm', 'Sign up with Ulfric.'),
  q('jagged-crown', 'The Jagged Crown', 'Civil War', 'Korvanjund', 'First joint operation for either side.'),

  // Standing stones
  q('guardian-stones', 'The Guardian Stones', 'Standing Stone', 'Road to Riverwood', 'Warrior, Mage or Thief: those skills grow 20% faster.'),
  q('lover-stone', 'The Lover Stone', 'Standing Stone', 'East of Markarth', 'Every skill grows 15% faster. Best for hybrids.'),
  q('steed-stone', 'The Steed Stone', 'Standing Stone', 'Northwest of Solitude', '+100 carry weight and worn armor weighs nothing.'),
  q('lord-stone', 'The Lord Stone', 'Standing Stone', 'East of Morthal', '+50 armor and 25% magic resistance.'),
  q('atronach-stone', 'The Atronach Stone', 'Standing Stone', 'South of Windhelm', '+50 Magicka and 50% spell absorption, with slower magicka regeneration.'),
]

export const QUEST_BY_ID: Record<string, Quest> = Object.fromEntries(QUESTS.map((x) => [x.id, x]))

export interface QuestRoute {
  id: string
  name: string
  summary: string
  /** Quest ids, or `!text` for a free-form step. */
  steps: string[]
}

const OPENING = ['unbound', 'guardian-stones', 'before-the-storm', 'golden-claw', 'bleak-falls-barrow', 'dragon-rising']

export const ROUTES: QuestRoute[] = [
  {
    id: 'dragonborn-classic', name: 'The Classic Dragonborn', summary: 'Main quest front to back, with the detours that pay for themselves.',
    steps: [...OPENING, 'way-of-the-voice', 'horn-of-jurgen', 'blade-in-the-dark', 'book-of-love', 'diplomatic-immunity', 'cornered-rat', 'alduins-wall', 'throat-of-the-world', 'discerning-transmundane', 'elder-knowledge', 'alduins-bane', 'the-fallen', 'dragonslayer'],
  },
  {
    id: 'warrior-road', name: "The Warrior's Road", summary: 'Whiterun, the Companions, then heavy-hitting artifacts.',
    steps: [...OPENING, 'take-up-arms', 'proving-honor', '!Buy Breezehome and use the Whiterun forge to level Smithing', 'way-of-the-voice', 'steed-stone', 'the-silver-hand', 'glory-of-the-dead', 'cursed-tribe', 'unfathomable-depths', 'forbidden-legend', 'boethiahs-calling'],
  },
  {
    id: 'mage-apprenticeship', name: "The Mage's Apprenticeship", summary: 'Straight to Winterhold for spells, then Arch-Mage.',
    steps: ['unbound', 'guardian-stones', 'before-the-storm', 'bleak-falls-barrow', '!Carriage from Whiterun to Winterhold', 'first-lessons', 'under-saarthal', 'black-star', 'hitting-the-books', 'dragon-rising', 'way-of-the-voice', 'book-of-love', 'atronach-stone', 'staff-of-magnus', 'eye-of-magnus', 'discerning-transmundane', 'forbidden-legend'],
  },
  {
    id: 'shadow-path', name: 'The Shadow Path', summary: 'Riften first: the Thieves Guild, then the Dark Brotherhood.',
    steps: ['unbound', 'guardian-stones', 'before-the-storm', '!Carriage from Whiterun to Riften', 'chance-arrangement', 'loud-and-clear', 'book-of-love', 'innocence-lost', 'with-friends-like-these', 'sanctuary', 'speaking-with-silence', 'trinity-restored', 'cure-for-madness', 'pieces-of-the-past', 'hail-sithis', 'boethiahs-calling', 'darkness-returns'],
  },
  {
    id: 'hunter-trail', name: "The Hunter's Trail", summary: 'Ranged-first route ending with Auriel’s Bow.',
    steps: [...OPENING, '!Train Archery with Faendal in Riverwood', 'way-of-the-voice', 'chance-arrangement', 'loud-and-clear', 'sanctuary', 'dawnguard', 'awakening', 'bloodline', 'ill-met-by-moonlight', 'touching-the-sky', 'kindred-judgment'],
  },
  {
    id: 'undead-bane', name: 'Bane of the Undead', summary: 'Dawnbreaker, the Dawnguard, and every crypt on the way.',
    steps: [...OPENING, 'way-of-the-voice', 'lord-stone', 'break-of-dawn', 'only-cure', 'dawnguard', 'awakening', 'bloodline', 'book-of-love', 'forbidden-legend', 'touching-the-sky', 'kindred-judgment'],
  },
  {
    id: 'artifact-hunt', name: 'The Daedric Artifact Hunt', summary: 'Every Daedric quest here, ordered by the level each one opens at.',
    steps: ['unbound', 'before-the-storm', 'bleak-falls-barrow', 'dragon-rising', 'black-star', 'mind-of-madness', 'house-of-horrors', 'waking-nightmare', 'ill-met-by-moonlight', 'cursed-tribe', 'daedras-best-friend', 'only-cure', 'break-of-dawn', 'night-to-remember', 'discerning-transmundane', 'pieces-of-the-past', 'whispering-door', 'boethiahs-calling'],
  },
  {
    id: 'crafting-track', name: 'The Crafting Fast-Track', summary: 'Get the three crafting skills moving before the fights get hard.',
    steps: ['unbound', 'guardian-stones', '!Pick every ingredient between Helgen and Riverwood', 'before-the-storm', 'bleak-falls-barrow', 'dragon-rising', '!Buy Breezehome and its alchemy lab', 'lover-stone', 'black-star', 'unfathomable-depths', '!Disenchant everything you find; keep petty soul gems filled', 'take-up-arms', 'lost-to-the-ages', 'discerning-transmundane'],
  },
  {
    id: 'solstheim', name: 'Road to Solstheim', summary: 'Enough of the main quest to open Solstheim, then the whole Dragonborn arc.',
    steps: [...OPENING, 'way-of-the-voice', 'horn-of-jurgen', 'dragonborn', 'temple-of-miraak', 'fate-of-the-skaal', 'gardener-of-men', 'summit-of-apocrypha'],
  },
  {
    id: 'puppeteer-path', name: "The Puppeteer's Path", summary: 'Thieves, assassins and the College for spells, collecting every useful staff on the way.',
    steps: ['unbound', 'guardian-stones', 'before-the-storm', 'bleak-falls-barrow', 'dragon-rising', '!Carriage to Riften; sell potions as you go', 'chance-arrangement', 'loud-and-clear', 'book-of-love', 'innocence-lost', 'with-friends-like-these', 'sanctuary', '!Take the Shrouded Hand Wraps (clothing, doubles dagger sneak attacks)', 'first-lessons', '!Buy Bound Bow, Muffle, Frenzy and the flesh spells at the College', 'under-saarthal', 'mind-of-madness', 'black-star', 'night-to-remember', 'waking-nightmare', 'lord-stone', 'pieces-of-the-past', 'staff-of-magnus', 'eye-of-magnus', 'hail-sithis'],
  },
  {
    id: 'thrall-puppeteer-path', name: "The Thrall Puppeteer's Road", summary: 'Picks up after the College and The Black Star: thieves and assassins to train stealth, the main quest to Dragonrend, Solstheim for the respec, then Dawnguard.',
    steps: ['first-lessons', 'under-saarthal', 'staff-of-magnus', 'eye-of-magnus', '!Dreams of the Dead: claim the Staff of Worms (Gallows Hall)', 'black-star', '!Raise a Dremora inside the Star before leaving (hard save first)',
      '!Buy Bound Bow from Phinis; take Mystic Binding, then Soul Stealer', '!Enchant Fortify Archery on gloves, ring and necklace',
      'chance-arrangement', 'loud-and-clear', 'book-of-love', 'innocence-lost', 'with-friends-like-these', 'sanctuary', '!Take the Shrouded Hand Wraps (clothing, doubles dagger sneak attacks)', 'speaking-with-silence', 'trinity-restored', 'cure-for-madness', 'hail-sithis', 'darkness-returns',
      'night-to-remember', 'mind-of-madness', 'pieces-of-the-past',
      'way-of-the-voice', 'horn-of-jurgen', 'blade-in-the-dark', 'diplomatic-immunity', 'cornered-rat', 'alduins-wall', 'throat-of-the-world', 'elder-knowledge', 'alduins-bane',
      'dragonborn', 'temple-of-miraak', 'fate-of-the-skaal', 'gardener-of-men', 'summit-of-apocrypha', '!Reread Waking Dreams: refund Two-Handed for one dragon soul',
      '!Reach Illusion 90 and take Master of the Mind', 'dawnguard', 'awakening', 'bloodline', 'touching-the-sky', 'kindred-judgment', 'the-fallen', 'dragonslayer'],
  },
]

export const ROUTE_BY_ID: Record<string, QuestRoute> = Object.fromEntries(ROUTES.map((r) => [r.id, r]))
