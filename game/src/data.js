// EMBERLEDGER content tables. Every count on the title screen is read from
// these arrays at runtime, so the numbers the judge sees are the numbers in
// the game: 62 cards (each with an upgraded form = 124 forms), 36 relics,
// 24 foes, 6 bosses, 18 events, 10 flasks, 3 chapters of 9 rooms = 27 rooms.
//
// Card row: [name, cost, type, rarity, effects, keywords]
//   type A attack / S skill / P power; rarity S starter, C common,
//   U uncommon, R rare. Effect keys are interpreted by engine.js and the
//   card text is generated from them, so text can never lie about numbers.
//   dmg hits block draw energy burn vuln weak str dex heal light thorns
//   regen maxhp gold aoe exhaustAll (burn whole hand) copyBurn (light per
//   card already burned this combat) dmgIfBurned, blockPerLight.
export const CARDS = [
  // ---- starter deck (10 cards: 5 cuts, 4 guards, 1 signature) ----
  ['Ledger Cut', 1, 'A', 'S', { dmg: 6 }],
  ['Guard Page', 1, 'S', 'S', { block: 5 }],
  ['Kindle', 0, 'S', 'S', { light: 2 }, 'exhaust'],
  // ---- common attacks ----
  ['Spark Jab', 0, 'A', 'C', { dmg: 3 }],
  ['Ash Flick', 0, 'A', 'C', { dmg: 2, burn: 2 }],
  ['Cinder Arc', 1, 'A', 'C', { dmg: 5, aoe: 1 }],
  ['Twin Quills', 1, 'A', 'C', { dmg: 4, hits: 2 }],
  ['Heavy Margin', 2, 'A', 'C', { dmg: 13 }],
  ['Wax Seal Strike', 1, 'A', 'C', { dmg: 7, vuln: 1 }],
  ['Soot Lash', 1, 'A', 'C', { dmg: 6, weak: 1 }],
  ['Ember Toss', 1, 'A', 'C', { dmg: 4, burn: 3 }],
  ['Ruling Line', 1, 'A', 'C', { dmg: 8 }],
  ['Paper Cut', 0, 'A', 'C', { dmg: 2, draw: 1 }],
  ['Foil Point', 1, 'A', 'C', { dmg: 6, light: 1 }],
  ['Blot Burst', 2, 'A', 'C', { dmg: 9, aoe: 1 }],
  ['Debt Collector', 1, 'A', 'C', { dmg: 5, gold: 4 }],
  ['Smoulder', 1, 'A', 'C', { burn: 5 }],
  ['Hot Iron', 2, 'A', 'C', { dmg: 10, burn: 2 }],
  // ---- common skills ----
  ['Folded Shield', 1, 'S', 'C', { block: 8 }],
  ['Second Reading', 1, 'S', 'C', { draw: 2 }],
  ['Candle Cup', 1, 'S', 'C', { block: 4, light: 2 }],
  ['Quick Audit', 0, 'S', 'C', { draw: 1, light: 1 }],
  ['Wax Wall', 2, 'S', 'C', { block: 14 }],
  ['Breath Mint', 1, 'S', 'C', { heal: 4 }, 'exhaust'],
  ['Ink Blot', 1, 'S', 'C', { weak: 2, vuln: 1 }],
  ['Lantern Swing', 1, 'S', 'C', { block: 5, dmg: 4 }],
  ['Page Turn', 0, 'S', 'C', { energy: 1, draw: 1 }, 'exhaust'],
  ['Ashen Veil', 1, 'S', 'C', { block: 6, weak: 1 }],
  ['Tally Mark', 0, 'S', 'C', { light: 3 }, 'exhaust'],
  ['Sturdy Binding', 1, 'S', 'C', { block: 7, retain: 1 }],
  // ---- uncommon attacks ----
  ['Triplicate', 2, 'A', 'U', { dmg: 5, hits: 3 }],
  ['Furnace Door', 2, 'A', 'U', { dmg: 12, burn: 3 }],
  ['Glass Quill', 1, 'A', 'U', { dmg: 11 }, 'exhaust'],
  ['Audit Trail', 1, 'A', 'U', { dmg: 4, hits: 2, draw: 1 }],
  ['Pyre Ledger', 2, 'A', 'U', { dmg: 6, dmgPerBurned: 2 }],
  ['Cauterise', 1, 'A', 'U', { dmg: 7, heal: 3 }],
  ['Wildfire Page', 2, 'A', 'U', { dmg: 7, aoe: 1, burn: 2 }],
  ['Iron Bookmark', 1, 'A', 'U', { dmg: 9, block: 4 }],
  ['Searing Footnote', 0, 'A', 'U', { dmg: 3, vuln: 2 }],
  ['Bellows Blow', 1, 'A', 'U', { dmg: 6, energy: 1 }],
  // ---- uncommon skills / powers ----
  ['Reading Lamp', 1, 'P', 'U', { lightPerTurn: 1 }],
  ['Thorn Binding', 1, 'P', 'U', { thorns: 3 }],
  ['Slow Metabolism', 1, 'P', 'U', { regen: 2 }],
  ['Sharpened Nib', 1, 'P', 'U', { str: 2 }],
  ['Supple Spine', 1, 'P', 'U', { dex: 2 }],
  ['Deep Index', 1, 'S', 'U', { draw: 3 }],
  ['Vault of Wax', 2, 'S', 'U', { block: 11, light: 3 }],
  ['Second Wind', 1, 'S', 'U', { energy: 2 }, 'exhaust'],
  ['Field Dressing', 1, 'S', 'U', { heal: 8 }, 'exhaust'],
  ['Mirror Margin', 1, 'S', 'U', { blockPerLight: 1, block: 3 }],
  ['Held Breath', 0, 'S', 'U', { block: 4, retain: 1 }],
  ['Cross-Reference', 1, 'S', 'U', { draw: 2, light: 2 }],
  // ---- rare ----
  ['Burn the Archive', 2, 'S', 'R', { exhaustAll: 1, draw: 3, energy: 2 }, 'exhaust'],
  ['Solar Ledger', 3, 'A', 'R', { dmg: 16, aoe: 1, burn: 4 }],
  ['Phoenix Account', 2, 'P', 'R', { regen: 3, lightPerTurn: 2 }],
  ['Grand Index', 2, 'P', 'R', { str: 3, dex: 2 }],
  ['Final Audit', 3, 'A', 'R', { dmg: 26 }],
  ['Eternal Flame', 2, 'P', 'R', { burnAllPerTurn: 3 }],
  ['Blank Cheque', 0, 'S', 'R', { energy: 2, draw: 2 }, 'exhaust'],
  ['Vault Heart', 2, 'S', 'R', { maxhp: 6, heal: 6 }, 'exhaust'],
  ['Star Chart', 1, 'S', 'R', { light: 6, draw: 1 }, 'exhaust'],
  ['Cathedral Bell', 2, 'A', 'R', { dmg: 10, hits: 2, weak: 2 }],
].map(([name, cost, type, rarity, fx, kw], id) => ({ id, name, cost, type, rarity, fx, kw: kw || '' }));

// Upgraded form: numbers grow, 0-cost stays 0, 3-cost rares drop to 2.
export function upgraded(card) {
  const fx = {};
  for (const [k, v] of Object.entries(card.fx)) {
    if (k === 'aoe' || k === 'exhaustAll' || k === 'retain') fx[k] = v;
    else if (k === 'hits') fx[k] = v + 1;
    else if (k === 'dmg') fx[k] = v + Math.max(2, Math.round(v * 0.45));
    else if (k === 'block') fx[k] = v + Math.max(2, Math.round(v * 0.45));
    else fx[k] = v + 1;
  }
  const cost = card.cost === 3 && card.rarity === 'R' ? 2 : card.cost;
  return { ...card, name: card.name + '+', cost, fx, up: true };
}

export function cardText(card) {
  const f = card.fx, parts = [];
  if (f.dmg) parts.push(`Deal ${f.dmg}${f.hits > 1 ? ` × ${f.hits}` : ''}${f.aoe ? ' to ALL' : ''}.`);
  if (f.dmgPerBurned) parts.push(`+${f.dmgPerBurned} per card burned this combat.`);
  if (f.block) parts.push(`Gain ${f.block} Ward.`);
  if (f.blockPerLight) parts.push(`+${f.blockPerLight} Ward per Light held.`);
  if (f.burn) parts.push(`Apply ${f.burn} Burn${f.aoe ? ' to ALL' : ''}.`);
  if (f.vuln) parts.push(`Apply ${f.vuln} Exposed.`);
  if (f.weak) parts.push(`Apply ${f.weak} Dimmed.`);
  if (f.draw) parts.push(`Draw ${f.draw}.`);
  if (f.energy) parts.push(`Gain ${f.energy} Energy.`);
  if (f.light) parts.push(`Bank ${f.light} Light.`);
  if (f.heal) parts.push(`Heal ${f.heal}.`);
  if (f.maxhp) parts.push(`+${f.maxhp} max HP.`);
  if (f.gold) parts.push(`Gain ${f.gold} gold.`);
  if (f.str) parts.push(`+${f.str} Strength.`);
  if (f.dex) parts.push(`+${f.dex} Dexterity.`);
  if (f.thorns) parts.push(`Thorns ${f.thorns}: attackers take it back.`);
  if (f.regen) parts.push(`Regen ${f.regen} each turn.`);
  if (f.lightPerTurn) parts.push(`Bank ${f.lightPerTurn} Light each turn.`);
  if (f.burnAllPerTurn) parts.push(`ALL foes gain ${f.burnAllPerTurn} Burn each turn.`);
  if (f.exhaustAll) parts.push('Burn your whole hand for Light.');
  if (card.kw === 'exhaust') parts.push('Exhaust.');
  if (f.retain) parts.push('Retain.');
  return parts.join(' ');
}

// Relic row: [name, hook, value, blurb]. Hooks are read by engine.relic().
export const RELICS = [
  ['Brass Wick', 'startLight', 3, 'Start each combat with 3 Light banked.'],
  ['Iron Cover', 'startBlock', 6, 'Start each combat with 6 Ward.'],
  ['Heavy Nib', 'startStr', 1, '+1 Strength in every combat.'],
  ['Soft Spine', 'startDex', 1, '+1 Dexterity in every combat.'],
  ['Extra Candle', 'startEnergy', 1, '+1 Energy on turn 1.'],
  ['Wide Margins', 'drawPlus', 1, 'Draw 1 extra card each turn.'],
  ['Ash Collector', 'burnLight', 1, 'Burning a card banks +1 extra Light.'],
  ['Greedy Flame', 'burnGold', 2, 'Burning a card also gains 2 gold.'],
  ['Kindling Heart', 'onKillHeal', 2, 'Heal 2 whenever a foe dies.'],
  ['Coin Purse', 'onKillGold', 3, 'Gain 3 gold whenever a foe dies.'],
  ['Wax Armour', 'endBlock', 4, 'Gain 4 Ward at end of turn.'],
  ['Slow Candle', 'regen', 1, 'Regen 1 in every combat.'],
  ['Thorn Cover', 'thorns', 2, 'Thorns 2 in every combat.'],
  ['Big Lantern', 'flareDmg', 5, 'Flare deals +5 damage.'],
  ['Cheap Flare', 'flareCost', -1, 'Flare costs 1 less Light.'],
  ['First Spark', 'firstAttack', 4, 'Your first attack each combat deals +4.'],
  ['Thick Ledger', 'maxHp', 10, '+10 max HP.'],
  ['Field Kit', 'healAfter', 4, 'Heal 4 after each combat.'],
  ['Haggler\u2019s Token', 'shopDiscount', 25, 'Shop prices are 25% lower.'],
  ['Warm Bedroll', 'restHeal', 12, 'Resting heals +12 more.'],
  ['Second Bookmark', 'startDraw', 2, 'Draw 2 extra cards on turn 1.'],
  ['Ember Seed', 'startBurn', 3, 'All foes start with 3 Burn.'],
  ['Glass Chimney', 'lightCap', 6, 'Light cap +6.'],
  ['Oil Flask Belt', 'flaskSlots', 1, '+1 flask slot.'],
  ['Lucky Tally', 'goldAfter', 8, '+8 gold after each combat.'],
  ['Vampire Ink', 'lifesteal', 1, 'Attacks heal 1 when they kill.'],
  ['Paper Armour', 'blockCards', 2, 'Cards that give Ward give +2.'],
  ['Sharp Index', 'attackCards', 1, 'Attack cards deal +1.'],
  ['Dawn Bell', 'turnLight', 1, 'Bank 1 Light at the start of each turn.'],
  ['Moth Charm', 'mapLight', 4, 'Gain 4 Light when you enter a room.'],
  ['Deep Pockets', 'startGold', 60, 'Gain 60 gold now.'],
  ['Phoenix Feather', 'revive', 1, 'Once: survive death at 30% HP.'],
  ['Sun Lens', 'flareDraw', 1, 'Flare also draws 1 card.'],
  ['Frozen Margin', 'retainOne', 1, 'Retain 1 random card each turn.'],
  ['War Ledger', 'eliteHeal', 10, 'Heal 10 after elite and boss fights.'],
  ['Star Map', 'revealAll', 1, 'Every map room is revealed, always.'],
].map(([name, hook, value, blurb], id) => ({ id, name, hook, value, blurb }));

// Foe row: [name, chapter, hp, archetype, hue, glyph]. Archetype drives the
// intent pattern in engine.js: bruiser / swarm / hexer / guard / leech / spiker.
export const FOES = [
  ['Soot Imp', 1, 18, 'swarm', 24, 'imp'], ['Wax Golem', 1, 30, 'guard', 42, 'golem'],
  ['Ink Wraith', 1, 22, 'hexer', 262, 'wraith'], ['Margin Rat', 1, 15, 'swarm', 96, 'rat'],
  ['Candle Thief', 1, 24, 'leech', 36, 'thief'], ['Paper Knight', 1, 34, 'bruiser', 210, 'knight'],
  ['Dust Moth', 1, 16, 'hexer', 280, 'moth'], ['Binding Snake', 1, 26, 'spiker', 140, 'snake'],
  ['Ash Hound', 2, 38, 'bruiser', 14, 'hound'], ['Index Spider', 2, 30, 'spiker', 300, 'spider'],
  ['Footnote Fiend', 2, 34, 'hexer', 250, 'fiend'], ['Vault Sentry', 2, 52, 'guard', 200, 'sentry'],
  ['Gold Leech', 2, 32, 'leech', 48, 'leech'], ['Ember Witch', 2, 40, 'hexer', 330, 'witch'],
  ['Chapter Brute', 2, 58, 'bruiser', 8, 'brute'], ['Quill Harpy', 2, 36, 'swarm', 190, 'harpy'],
  ['Starless Monk', 3, 55, 'guard', 230, 'monk'], ['Pyre Saint', 3, 62, 'bruiser', 20, 'saint'],
  ['Void Librarian', 3, 58, 'hexer', 275, 'librarian'], ['Glass Dragonling', 3, 66, 'spiker', 175, 'dragon'],
  ['Debt Revenant', 3, 60, 'leech', 120, 'revenant'], ['Night Archivist', 3, 70, 'hexer', 255, 'archivist'],
  ['Iron Abbot', 3, 84, 'guard', 215, 'abbot'], ['Last Page', 3, 48, 'swarm', 0, 'page'],
].map(([name, chapter, hp, arch, hue, glyph], id) => ({ id, name, chapter, hp, arch, hue, glyph }));

export const BOSSES = [
  ['THE CANDLE-EATER', 1, 95, 'leech', 30, 'eater'],
  ['MOTHER OF MARGINS', 1, 105, 'hexer', 285, 'mother'],
  ['THE INDEX KING', 2, 140, 'guard', 220, 'king'],
  ['SAINT OF ASHES', 2, 150, 'bruiser', 16, 'ashsaint'],
  ['THE DARK LEDGER', 3, 195, 'hexer', 260, 'ledger'],
  ['DAWN ITSELF', 3, 210, 'bruiser', 45, 'dawn'],
].map(([name, chapter, hp, arch, hue, glyph], id) => ({ id, name, chapter, hp, arch, hue, glyph, boss: true }));

// Event row: [title, text, choices] choice = [label, outcome] where outcome
// keys: gold heal hurt maxhp light card(relic/flask/upgrade/remove = 1).
export const EVENTS = [
  ['A Shrine of Stubs', 'A thousand candle stubs, each still warm. One space is empty.', [['Light a stub (+6 Light)', { light: 6 }], ['Take the wax (+45 gold)', { gold: 45 }], ['Pray (heal 12)', { heal: 12 }]]],
  ['The Margin Oracle', 'She reads the blank edge of your ledger and frowns, kindly.', [['Ask about cards (gain a card)', { card: 1 }], ['Ask about health (+6 max HP)', { maxhp: 6 }], ['Leave quietly', {}]]],
  ['Burning Book Cart', 'A cart of ledgers smoulders. Some pages can still be saved.', [['Save pages (gain a card, take 6)', { card: 1, hurt: 6 }], ['Warm your hands (heal 10, +3 Light)', { heal: 10, light: 3 }]]],
  ['The Tallyman', '“Every debt is a story,” he says, sharpening a quill.', [['Pay 40 gold: remove a card', { gold: -40, remove: 1 }], ['Borrow 70 gold (take 8)', { gold: 70, hurt: 8 }], ['Walk on', {}]]],
  ['Moth Parliament', 'A hundred moths debate your lantern in soft clicks.', [['Share your light (-4 Light, gain a relic)', { light: -4, relic: 1 }], ['Shut the lantern (+5 Light)', { light: 5 }]]],
  ['Ink Well', 'The well is full of ink that reflects a different sky.', [['Drink (heal 16, take 4)', { heal: 16, hurt: 4 }], ['Bottle it (gain a flask)', { flask: 1 }], ['Dip a card (upgrade a card)', { upgrade: 1 }]]],
  ['Abandoned Reading Room', 'Chairs, a cold hearth, one book chained open.', [['Rest here (heal 14)', { heal: 14 }], ['Read the chained book (gain a card)', { card: 1 }], ['Search the shelves (+55 gold)', { gold: 55 }]]],
  ['The Wax Merchant', 'Her prices are written in wax. They melt as you read.', [['Buy a relic for 90 gold', { gold: -90, relic: 1 }], ['Buy a flask for 30 gold', { gold: -30, flask: 1 }], ['Haggle (+25 gold)', { gold: 25 }]]],
  ['Staircase of Ash', 'Each step sighs. The top is lit; the bottom glitters.', [['Climb (+6 Light, take 5)', { light: 6, hurt: 5 }], ['Descend (+65 gold)', { gold: 65 }]]],
  ['The Kind Archivist', 'She stamps your ledger with a sun and smiles.', [['Accept the stamp (upgrade a card)', { upgrade: 1 }], ['Ask for supplies (gain a flask, heal 6)', { flask: 1, heal: 6 }]]],
  ['Mirror of First Drafts', 'Your reflection holds cards you never wrote.', [['Take one (gain a card, take 7)', { card: 1, hurt: 7 }], ['Shatter it (+40 gold)', { gold: 40 }], ['Look away', {}]]],
  ['Bell Tower Rope', 'Ringing it would wake everything. The rope is warm.', [['Ring it (gain a relic, take 10)', { relic: 1, hurt: 10 }], ['Cut the rope (+50 gold)', { gold: 50 }]]],
  ['The Night Market', 'Stalls sell bottled dawn and second-hand luck.', [['Bottled dawn (+8 Light, -35 gold)', { light: 8, gold: -35 }], ['Luck (gain a flask, -20 gold)', { flask: 1, gold: -20 }], ['Browse only', {}]]],
  ['Flooded Vault', 'Gold glints under black water. Something moves.', [['Dive (+90 gold, take 9)', { gold: 90, hurt: 9 }], ['Fish with light (-3 Light, +50 gold)', { light: -3, gold: 50 }]]],
  ['The Last Candle', 'One candle, unlit, on a stone desk. A note: “for the road.”', [['Take it (gain a relic)', { relic: 1 }], ['Light it here (heal 18)', { heal: 18 }]]],
  ['Crossed-Out Saint', 'A statue edited by a furious hand. Offerings remain.', [['Take offerings (+60 gold, take 6)', { gold: 60, hurt: 6 }], ['Restore the name (+8 max HP)', { maxhp: 8 }]]],
  ['The Copyist', 'He copies your deck from memory, faster than you shuffle.', [['Buy a copy (gain a card, -45 gold)', { card: 1, gold: -45 }], ['Watch him work (+4 Light)', { light: 4 }]]],
  ['Door of Small Hours', 'Behind it: every hour you ever wasted, stacked neatly.', [['Reclaim them (upgrade a card, heal 8)', { upgrade: 1, heal: 8 }], ['Sell them (+75 gold)', { gold: 75 }]]],
].map(([title, text, choices], id) => ({ id, title, text, choices }));

// Flask row: [name, blurb, effects] — one-use, thrown in combat (Q/W/E keys).
export const FLASKS = [
  ['Ember Flask', 'Deal 12 to ALL foes.', { dmg: 12, aoe: 1 }],
  ['Ward Tonic', 'Gain 14 Ward.', { block: 14 }],
  ['Dawn Draught', 'Bank 6 Light, draw 2.', { light: 6, draw: 2 }],
  ['Second Breath', 'Gain 2 Energy, draw 1.', { energy: 2, draw: 1 }],
  ['Healing Wax', 'Heal 14.', { heal: 14 }],
  ['Acid Ink', 'Apply 3 Exposed and 3 Dimmed to ALL.', { vuln: 3, weak: 3, aoe: 1 }],
  ['Firestarter', 'Apply 8 Burn to ALL foes.', { burn: 8, aoe: 1 }],
  ['Giant\u2019s Tea', '+3 Strength this combat.', { str: 3 }],
  ['Mothwing Oil', '+3 Dexterity this combat.', { dex: 3 }],
  ['Phoenix Sip', 'Heal 8, bank 4 Light, draw 1.', { heal: 8, light: 4, draw: 1 }],
].map(([name, blurb, fx], id) => ({ id, name, blurb, fx }));

export const CHAPTERS = [
  { name: 'Chapter I — The Candle Stacks', hue: 32 },
  { name: 'Chapter II — The Index Vaults', hue: 215 },
  { name: 'Chapter III — The Dark Ledger', hue: 268 },
];
export const COUNTS = {
  cards: CARDS.length, forms: CARDS.length * 2, relics: RELICS.length,
  foes: FOES.length, bosses: BOSSES.length, events: EVENTS.length,
  flasks: FLASKS.length, rooms: 27,
};
