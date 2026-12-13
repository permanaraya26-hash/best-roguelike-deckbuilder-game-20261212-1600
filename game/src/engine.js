// EMBERLEDGER engine: run state, branching room map, turn-based card combat.
// Signature rule: any card in hand can be BURNED instead of played — it is
// exhausted for the combat and banks Light (cost + 2). Light is spent on the
// Flare in combat, reveals fogged map rooms at 5+, buys shortcuts between
// rows, and warms you at camp. Combat decisions literally light the road.
import { CARDS, RELICS, FOES, BOSSES, EVENTS, FLASKS, CHAPTERS, upgraded } from './data.js';
import { makeRng } from './random.js';

export const FLARE_COST = 3, SHORTCUT_COST = 5, REVEAL_AT = 5;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('emberledger-' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('emberledger-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

export function newGame(seed) {
  const g = {
    seed, rng: makeRng(seed), screen: 'title', overlay: null, // deck | help
    chapter: 1, hp: 78, maxHp: 78, gold: 99, light: 4,
    deck: [], relics: [], flasks: [0], map: null, node: null, room: 0,
    combat: null, reward: null, event: null, shop: null, pick: null,
    log: [], fx: [], sfx: [], sel: -1, hover: null, msg: '',
    stats: { burned: 0, kills: 0, cardsPlayed: 0, rooms: 0, flares: 0 },
    meta: store.get('meta', { runs: 0, wins: 0, bestChapter: 0, burned: 0 }),
    over: null,
  };
  const starter = [0, 0, 0, 0, 0, 1, 1, 1, 1, 2]; // 5 cuts, 4 guards, Kindle
  g.deck = starter.map((id) => ({ id, up: false }));
  return g;
}
export const cardOf = (inst) => (inst.up ? upgraded(CARDS[inst.id]) : CARDS[inst.id]);
export function relic(g, hook) {
  let v = 0;
  for (const id of g.relics) if (RELICS[id].hook === hook) v += RELICS[id].value;
  return v;
}
export const lightCap = (g) => 12 + relic(g, 'lightCap');
export function bankLight(g, n) { g.light = Math.max(0, Math.min(lightCap(g), g.light + n)); }
function log(g, s) { g.log.push(s); if (g.log.length > 7) g.log.shift(); }
function float(g, x, y, text, color) { g.fx.push({ x, y, text, color, t: 0 }); }
export { log, float };

export function startRun(g) {
  g.meta.runs++; store.set('meta', g.meta);
  g.chapter = 1; g.room = 0; g.node = null;
  genMap(g);
  g.screen = 'map';
  log(g, 'The ledger opens. Burn cards to bank Light; Light lights the road.');
}

// ---- map: 9 rows per chapter, boss on row 9; 3 chapters = 27 rooms a run
const NODE_TYPES = ['combat', 'combat', 'combat', 'elite', 'event', 'event', 'rest', 'shop', 'treasure'];
export function genMap(g) {
  const rows = [];
  for (let r = 0; r < 9; r++) {
    if (r === 8) { rows.push([{ row: r, col: 0, x: 0.5, type: 'boss', next: [] }]); continue; }
    const n = r === 0 ? 3 : g.rng.int(2, 4);
    const row = [];
    for (let c = 0; c < n; c++) {
      let type;
      if (r === 0) type = 'combat';
      else if (r === 7) type = g.rng.chance(0.6) ? 'rest' : 'shop';
      else if (r === 4 && c === 0) type = 'treasure';
      else type = g.rng.pick(NODE_TYPES);
      if (type === 'elite' && r < 2) type = 'combat';
      row.push({ row: r, col: c, x: (c + 0.5) / n, type, next: [], done: false });
    }
    rows.push(row);
  }
  for (let r = 0; r < 8; r++) {
    for (const node of rows[r]) {
      const sorted = rows[r + 1].slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next = sorted.slice(0, g.rng.chance(0.55) ? 2 : 1).map((n) => n.col);
    }
    // every next-row node must be reachable from somewhere
    for (const nxt of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(nxt.col))) {
        const near = rows[r].slice().sort((a, b) => Math.abs(a.x - nxt.x) - Math.abs(b.x - nxt.x))[0];
        near.next.push(nxt.col);
      }
    }
  }
  g.map = rows;
}
export function reachable(g) {
  if (!g.map) return [];
  if (!g.node) return g.map[0];
  const out = g.map[g.node.row + 1]?.filter((n) => g.node.next.includes(n.col)) || [];
  return out;
}
export function shortcutTargets(g) {
  if (!g.node || g.light < SHORTCUT_COST) return [];
  return g.map[g.node.row + 2] || [];
}
export const revealed = (g, node) =>
  relic(g, 'revealAll') > 0 || g.light >= REVEAL_AT || node.type === 'boss' ||
  !g.node || node.row <= g.node.row + 1;

export function enterNode(g, node, viaShortcut = false) {
  if (viaShortcut) { bankLight(g, -SHORTCUT_COST); log(g, `Shortcut: burned ${SHORTCUT_COST} Light to skip a row.`); }
  g.node = node; node.done = true; g.room++; g.stats.rooms++;
  bankLight(g, relic(g, 'mapLight'));
  g.sel = -1;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') startCombat(g, node.type);
  else if (node.type === 'event') { g.event = EVENTS[g.rng.int(0, EVENTS.length - 1)]; g.screen = 'event'; }
  else if (node.type === 'rest') g.screen = 'rest';
  else if (node.type === 'shop') { genShop(g); g.screen = 'shop'; }
  else if (node.type === 'treasure') {
    g.reward = { gold: g.rng.int(35, 70), cards: rollCards(g, 3), relic: rollRelic(g), flask: rollFlask(g), title: 'Treasure cache' };
    g.gold += g.reward.gold; g.screen = 'reward';
  }
  g.sfx.push('room');
}

// ---- combat
function spawnFoe(g, def, elite) {
  const hpMul = (def.boss ? 1 : 1 + (g.chapter - 1) * 0.18) * (elite ? 1.45 : 1); // boss HP is already chapter-scaled in data.js
  const hp = Math.round(def.hp * hpMul * g.rng.next() * 0.16 + def.hp * hpMul * 0.92);
  return {
    def, name: def.name, hp, maxHp: hp, block: 0, burn: 0, vuln: 0, weak: 0,
    str: elite ? 2 : 0, turn: 0, intent: null, elite: !!elite, phase: 1, shake: 0,
  };
}
export function startCombat(g, kind) {
  const pool = FOES.filter((f) => f.chapter === g.chapter);
  let foes;
  if (kind === 'boss') foes = [spawnFoe(g, g.rng.pick(BOSSES.filter((b) => b.chapter === g.chapter)), false)];
  else if (kind === 'elite') foes = [spawnFoe(g, g.rng.pick(pool), true)];
  else {
    const n = g.chapter === 1 && g.room <= 1 ? 2 : g.rng.pick([1, 2, 2, 3]);
    foes = Array.from({ length: n }, () => spawnFoe(g, g.rng.pick(pool), false));
    if (n === 1) foes[0].hp = foes[0].maxHp = Math.round(foes[0].maxHp * 1.35);
  }
  g.combat = {
    kind, foes, draw: g.rng.shuffle(g.deck.map((c) => ({ ...c }))), hand: [], discard: [], burned: [],
    energy: 3, maxEnergy: 3, block: 0, turn: 1, burnedCount: 0, firstAttackDone: false,
    str: relic(g, 'startStr'), dex: relic(g, 'startDex'), thorns: relic(g, 'thorns'),
    regen: relic(g, 'regen'), lightPerTurn: 0, burnAllPerTurn: 0, over: false,
  };
  const c = g.combat;
  c.block += relic(g, 'startBlock');
  bankLight(g, relic(g, 'startLight'));
  for (const f of foes) f.burn += relic(g, 'startBurn');
  drawCards(g, 5 + relic(g, 'drawPlus') + relic(g, 'startDraw'));
  c.energy += relic(g, 'startEnergy');
  for (const f of foes) rollIntent(g, f);
  g.screen = 'combat'; g.sel = -1;
  log(g, kind === 'boss' ? `${foes[0].name} bars the way.` : `${foes.map((f) => f.name).join(', ')} — intents shown above each foe.`);
}
function drawCards(g, n) {
  const c = g.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.draw.length) { c.draw = g.rng.shuffle(c.discard); c.discard = []; }
    if (!c.draw.length) return;
    c.hand.push(c.draw.pop());
  }
}
// Intent patterns per archetype: attack / defend / buff / hex / leech / spike.
const PATTERNS = {
  bruiser: ['atk', 'atk', 'heavy', 'buff'], swarm: ['atk', 'multi', 'atk', 'def'],
  hexer: ['hex', 'atk', 'buff', 'hex'], guard: ['def', 'atk', 'def', 'heavy'],
  leech: ['leech', 'atk', 'leech', 'def'], spiker: ['spike', 'atk', 'multi', 'spike'],
};
function rollIntent(g, f) {
  const pat = PATTERNS[f.def.arch];
  let kind = pat[f.turn % pat.length];
  if (f.def.boss && f.hp < f.maxHp * 0.5 && f.phase === 1) {
    f.phase = 2; f.str += 3; kind = 'heavy';
    log(g, `${f.name} enters a second phase: +3 Strength!`);
  }
  const base = 3 + g.chapter * 2 + Math.floor(f.maxHp / 30) + f.str;
  const dmg = Math.max(1, Math.round(base * (kind === 'heavy' ? 1.7 : kind === 'multi' ? 0.55 : 1)));
  f.intent = { kind, dmg, hits: kind === 'multi' ? 3 : 1 };
  f.turn++;
}
export const intentText = (f) => ({
  atk: `⚔ ${f.intent.dmg}`, heavy: `⚔⚔ ${f.intent.dmg}`, multi: `⚔ ${f.intent.dmg}×${f.intent.hits}`,
  def: '🛡 Ward', buff: '⬆ Strength', hex: '✦ Hex', leech: `♥ drain ${f.intent.dmg}`, spike: '✚ Thorns',
}[f.intent.kind]);

function hurtFoe(g, f, raw, isAttack = true) {
  if (f.hp <= 0) return 0;
  let dmg = raw;
  if (isAttack && f.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(f.block, dmg);
  f.block -= blocked; dmg -= blocked;
  f.hp -= dmg; f.shake = 1;
  float(g, f._x || 900, (f._y || 300) - 70, dmg > 0 ? `-${dmg}` : 'blocked', dmg > 0 ? '#ffd27a' : '#9fb7c9');
  if (f.hp <= 0) {
    g.stats.kills++;
    g.hp = Math.min(g.maxHp, g.hp + relic(g, 'onKillHeal'));
    g.gold += relic(g, 'onKillGold');
    log(g, `${f.name} burns down to ash.`);
    g.sfx.push('kill');
  }
  return dmg;
}
function hurtPlayer(g, raw, source) {
  const c = g.combat;
  let dmg = raw;
  if (source && source.weak > 0) dmg = Math.floor(dmg * 0.75);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked; dmg -= blocked;
  g.hp -= dmg;
  float(g, 215, 300, dmg > 0 ? `-${dmg}` : 'warded', dmg > 0 ? '#ff8a7a' : '#9fb7c9');
  if (source && c.thorns > 0 && raw > 0) hurtFoe(g, source, c.thorns, false);
  if (g.hp <= 0) {
    if (relic(g, 'revive') > 0 && !g._revived) {
      g._revived = true; g.hp = Math.round(g.maxHp * 0.3);
      log(g, 'The Phoenix Feather flares — you rise at 30% HP!');
      g.sfx.push('revive');
    } else endRun(g, false);
  }
}
function applyFx(g, fx, target, isCard = true) {
  const c = g.combat;
  const foes = fx.aoe ? c.foes.filter((f) => f.hp > 0) : [target].filter(Boolean);
  if (fx.dmg) {
    let base = fx.dmg + c.str + (isCard ? relic(g, 'attackCards') : 0);
    if (isCard && !c.firstAttackDone) { base += relic(g, 'firstAttack'); c.firstAttackDone = true; }
    if (fx.dmgPerBurned) base += fx.dmgPerBurned * c.burnedCount;
    for (const f of foes) for (let h = 0; h < (fx.hits || 1); h++) {
      const killed = f.hp > 0 && hurtFoe(g, f, base) >= f.hp;
      if (killed && relic(g, 'lifesteal')) g.hp = Math.min(g.maxHp, g.hp + 1);
    }
    g.sfx.push('hit');
  }
  for (const f of foes) {
    if (fx.burn) f.burn += fx.burn;
    if (fx.vuln) f.vuln += fx.vuln;
    if (fx.weak) f.weak += fx.weak;
  }
  if (fx.block) c.block += fx.block + c.dex + (isCard ? relic(g, 'blockCards') : 0);
  if (fx.blockPerLight) c.block += fx.blockPerLight * g.light;
  if (fx.draw) drawCards(g, fx.draw);
  if (fx.energy) c.energy += fx.energy;
  if (fx.light) bankLight(g, fx.light);
  if (fx.heal) g.hp = Math.min(g.maxHp, g.hp + fx.heal);
  if (fx.maxhp) { g.maxHp += fx.maxhp; g.hp += fx.maxhp; }
  if (fx.gold) g.gold += fx.gold;
  if (fx.str) c.str += fx.str;
  if (fx.dex) c.dex += fx.dex;
  if (fx.thorns) c.thorns += fx.thorns;
  if (fx.regen) c.regen += fx.regen;
  if (fx.lightPerTurn) c.lightPerTurn += fx.lightPerTurn;
  if (fx.burnAllPerTurn) c.burnAllPerTurn += fx.burnAllPerTurn;
}
export function playCard(g, handIdx, targetIdx = 0) {
  const c = g.combat; if (!c || c.over) return false;
  const inst = c.hand[handIdx]; if (!inst) return false;
  const card = cardOf(inst);
  if (card.cost > c.energy) { g.msg = 'Not enough Energy — burn a card for Light, or end turn.'; g.sfx.push('deny'); return false; }
  c.energy -= card.cost;
  c.hand.splice(handIdx, 1);
  g.stats.cardsPlayed++;
  let target = c.foes[targetIdx]?.hp > 0 ? c.foes[targetIdx] : c.foes.find((f) => f.hp > 0);
  if (card.fx.exhaustAll) {
    const n = c.hand.length;
    for (const h of c.hand) burnInstance(g, h, false);
    c.hand = [];
    log(g, `Burn the Archive: ${n} cards to ash, +${n * 2} Light.`);
  }
  applyFx(g, card.fx, target);
  if (card.kw === 'exhaust' || card.type === 'P') c.burned.push(inst); else c.discard.push(inst);
  log(g, `Played ${card.name}.`);
  g.sel = -1; g.msg = '';
  checkCombatEnd(g);
  return true;
}
function burnInstance(g, inst, announce = true) {
  const c = g.combat, card = cardOf(inst);
  const gain = card.cost + 2 + relic(g, 'burnLight');
  bankLight(g, gain);
  g.gold += relic(g, 'burnGold');
  c.burned.push(inst); c.burnedCount++; g.stats.burned++;
  if (announce) log(g, `Burned ${card.name} to ash: +${gain} Light (now ${g.light}).`);
}
export function burnCard(g, handIdx) {
  const c = g.combat; if (!c || c.over) return false;
  const inst = c.hand[handIdx]; if (!inst) return false;
  c.hand.splice(handIdx, 1);
  burnInstance(g, inst);
  g.sfx.push('burn'); g.sel = -1; g.msg = '';
  float(g, 215, 210, `+Light ${g.light}`, '#ffb347');
  return true;
}
export const flareCost = (g) => Math.max(1, FLARE_COST + relic(g, 'flareCost'));
export function flare(g) {
  const c = g.combat; if (!c || c.over) return false;
  const cost = flareCost(g);
  if (g.light < cost) { g.msg = `Flare needs ${cost} Light — burn a card first (select it, press B).`; g.sfx.push('deny'); return false; }
  bankLight(g, -cost); g.stats.flares++;
  const dmg = 9 + relic(g, 'flareDmg');
  for (const f of c.foes.filter((x) => x.hp > 0)) hurtFoe(g, f, dmg, false);
  if (relic(g, 'flareDraw')) drawCards(g, relic(g, 'flareDraw'));
  log(g, `FLARE: ${dmg} damage to all foes for ${cost} Light.`);
  g.sfx.push('flare'); g.msg = '';
  checkCombatEnd(g);
  return true;
}
export function useFlask(g, idx, targetIdx = 0) {
  const c = g.combat; if (!c || c.over || g.flasks[idx] === undefined) return false;
  const flask = FLASKS[g.flasks[idx]];
  g.flasks.splice(idx, 1);
  const target = c.foes[targetIdx]?.hp > 0 ? c.foes[targetIdx] : c.foes.find((f) => f.hp > 0);
  applyFx(g, flask.fx, target, false);
  log(g, `Threw ${flask.name}.`);
  g.sfx.push('flask');
  checkCombatEnd(g);
  return true;
}
export function endTurn(g) {
  const c = g.combat; if (!c || c.over) return;
  // retain: keyword cards + Frozen Margin keep one
  const kept = [];
  c.hand = c.hand.filter((inst) => {
    if (cardOf(inst).fx.retain) { kept.push(inst); return false; }
    return true;
  });
  if (relic(g, 'retainOne') && c.hand.length) kept.push(c.hand.pop());
  c.discard.push(...c.hand); c.hand = kept;
  c.block += relic(g, 'endBlock');
  // foes act
  for (const f of c.foes) {
    if (f.hp <= 0 || g.hp <= 0) continue;
    if (f.burn > 0) { hurtFoe(g, f, f.burn, false); f.burn = Math.max(0, f.burn - 1); if (f.hp <= 0) continue; }
    const it = f.intent;
    if (it.kind === 'atk' || it.kind === 'heavy' || it.kind === 'multi') {
      for (let h = 0; h < it.hits; h++) hurtPlayer(g, it.dmg, f);
      g.sfx.push('hurt');
    } else if (it.kind === 'def') { f.block += 8 + g.chapter * 3; log(g, `${f.name} raises Ward.`); }
    else if (it.kind === 'buff') { f.str += 2; log(g, `${f.name} grows stronger (+2 Strength).`); }
    else if (it.kind === 'hex') { c.str = Math.max(-3, c.str - 1); log(g, `${f.name} hexes you: -1 Strength this combat.`); }
    else if (it.kind === 'leech') { hurtPlayer(g, it.dmg, f); f.hp = Math.min(f.maxHp, f.hp + Math.ceil(it.dmg / 2)); }
    else if (it.kind === 'spike') { f.block += 5; hurtPlayer(g, 3 + g.chapter, f); }
    if (f.vuln > 0) f.vuln--;
    if (f.weak > 0) f.weak--;
    rollIntent(g, f);
  }
  if (g.hp <= 0) return;
  if (checkCombatEnd(g)) return;
  // new turn
  c.turn++; c.energy = c.maxEnergy; c.block = 0;
  if (c.regen) g.hp = Math.min(g.maxHp, g.hp + c.regen);
  if (c.lightPerTurn) bankLight(g, c.lightPerTurn);
  bankLight(g, relic(g, 'turnLight'));
  if (c.burnAllPerTurn) for (const f of c.foes) if (f.hp > 0) f.burn += c.burnAllPerTurn;
  drawCards(g, 5 + relic(g, 'drawPlus'));
  g.sel = -1;
  g.sfx.push('turn');
}
function checkCombatEnd(g) {
  const c = g.combat;
  if (!c || c.over || c.foes.some((f) => f.hp > 0)) return false;
  c.over = true;
  const gold = (c.kind === 'boss' ? 90 : c.kind === 'elite' ? 55 : g.rng.int(14, 30)) + relic(g, 'goldAfter');
  g.gold += gold;
  g.hp = Math.min(g.maxHp, g.hp + 2 + relic(g, 'healAfter') + (c.kind !== 'combat' ? relic(g, 'eliteHeal') : 0));
  g.reward = {
    gold, cards: rollCards(g, 3), title: c.kind === 'boss' ? 'Boss felled' : c.kind === 'elite' ? 'Elite felled' : 'Victory',
    relic: c.kind === 'combat' ? null : rollRelic(g),
    flask: g.rng.chance(0.35) ? rollFlask(g) : null, boss: c.kind === 'boss',
  };
  g.screen = 'reward';
  g.sfx.push('win');
  return true;
}

// ---- rewards / shop / rest / events
export function rollCards(g, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const roll = g.rng.next();
    const rarity = roll < 0.08 ? 'R' : roll < 0.38 ? 'U' : 'C';
    const pool = CARDS.filter((c) => c.rarity === rarity && !out.some((o) => o.id === c.id));
    out.push({ id: g.rng.pick(pool).id, up: g.rng.chance(0.12) });
  }
  return out;
}
export function rollRelic(g) {
  const pool = RELICS.filter((r) => !g.relics.includes(r.id));
  return pool.length ? g.rng.pick(pool).id : null;
}
export const rollFlask = (g) => g.rng.int(0, FLASKS.length - 1);
export const flaskSlots = (g) => 3 + relic(g, 'flaskSlots');
export function gainRelic(g, id) {
  if (id === null || id === undefined) return;
  g.relics.push(id);
  const r = RELICS[id];
  if (r.hook === 'maxHp') { g.maxHp += r.value; g.hp += r.value; }
  if (r.hook === 'startGold') g.gold += r.value;
  log(g, `Relic gained: ${r.name} — ${r.blurb}`);
}
export function takeRewardCard(g, idx) {
  if (idx >= 0 && g.reward.cards[idx]) {
    g.deck.push(g.reward.cards[idx]);
    log(g, `Added ${cardOf(g.reward.cards[idx]).name} to the deck (${g.deck.length} cards).`);
  }
  finishReward(g);
}
export function finishReward(g) {
  const r = g.reward;
  if (r?.relic !== null && r?.relic !== undefined) gainRelic(g, r.relic);
  if (r?.flask !== null && r?.flask !== undefined && g.flasks.length < flaskSlots(g)) {
    g.flasks.push(r.flask); log(g, `Flask gained: ${FLASKS[r.flask].name}.`);
  }
  const wasBoss = r?.boss;
  g.reward = null; g.combat = null;
  if (wasBoss) {
    if (g.chapter >= 3) { endRun(g, true); return; }
    g.chapter++; g.meta.bestChapter = Math.max(g.meta.bestChapter, g.chapter); store.set('meta', g.meta);
    g.hp = Math.min(g.maxHp, g.hp + Math.round(g.maxHp * 0.4));
    g.node = null; genMap(g);
    log(g, `${CHAPTERS[g.chapter - 1].name}. The road darkens; your Light carries over.`);
  }
  g.screen = 'map';
}
function genShop(g) {
  const disc = 1 - relic(g, 'shopDiscount') / 100;
  const price = (base) => Math.round(base * disc);
  g.shop = {
    cards: rollCards(g, 4).map((c) => ({ ...c, price: price(CARDS[c.id].rarity === 'R' ? 150 : CARDS[c.id].rarity === 'U' ? 85 : 50), sold: false })),
    relic: { id: rollRelic(g), price: price(160), sold: false },
    flask: { id: rollFlask(g), price: price(45), sold: false },
    removePrice: price(75), removed: false,
  };
}
export function buyShop(g, kind, idx = 0) {
  const s = g.shop; if (!s) return false;
  const item = kind === 'card' ? s.cards[idx] : s[kind];
  if (!item || item.sold || (kind === 'relic' && item.id === null)) return false;
  if (g.gold < item.price) { g.msg = 'Not enough gold.'; g.sfx.push('deny'); return false; }
  g.gold -= item.price; item.sold = true; g.msg = '';
  if (kind === 'card') { g.deck.push({ id: item.id, up: item.up }); log(g, `Bought ${cardOf(item).name}.`); }
  if (kind === 'relic') gainRelic(g, item.id);
  if (kind === 'flask') { if (g.flasks.length < flaskSlots(g)) g.flasks.push(item.id); }
  g.sfx.push('buy');
  return true;
}
export function restHeal(g) {
  const amt = Math.round(g.maxHp * 0.3) + relic(g, 'restHeal');
  g.hp = Math.min(g.maxHp, g.hp + amt);
  log(g, `Rested by the lantern: healed ${amt}.`);
  g.screen = 'map'; g.sfx.push('heal');
}
export function mapWarmth(g) { // spend Light on the map to heal
  if (g.light < 3 || g.hp >= g.maxHp) return false;
  bankLight(g, -3); g.hp = Math.min(g.maxHp, g.hp + 8);
  log(g, 'Lantern warmth: -3 Light, healed 8.');
  g.sfx.push('heal');
  return true;
}
export function chooseEvent(g, idx) {
  const ev = g.event; if (!ev) return;
  const [label, o] = ev.choices[idx];
  if ((o.gold && o.gold < 0 && g.gold < -o.gold) || (o.light && o.light < 0 && g.light < -o.light)) {
    g.msg = 'You cannot afford that choice.'; g.sfx.push('deny'); return;
  }
  g.msg = '';
  if (o.gold) g.gold = Math.max(0, g.gold + o.gold);
  if (o.light) bankLight(g, o.light);
  if (o.heal) g.hp = Math.min(g.maxHp, g.hp + o.heal);
  if (o.maxhp) { g.maxHp += o.maxhp; g.hp += o.maxhp; }
  if (o.hurt) { g.hp -= o.hurt; float(g, 640, 300, `-${o.hurt}`, '#ff8a7a'); }
  log(g, `${ev.title}: ${label}`);
  g.event = null; g.sfx.push('event');
  if (g.hp <= 0) { endRun(g, false); return; }
  if (o.card) { g.reward = { gold: 0, cards: rollCards(g, 3), title: ev.title, relic: null, flask: null }; g.screen = 'reward'; }
  else if (o.relic) { gainRelic(g, rollRelic(g)); g.screen = 'map'; }
  else if (o.flask) { if (g.flasks.length < flaskSlots(g)) g.flasks.push(rollFlask(g)); g.screen = 'map'; }
  else if (o.upgrade) { g.pick = { mode: 'upgrade', returnTo: 'map' }; g.screen = 'pick'; }
  else if (o.remove) { g.pick = { mode: 'remove', returnTo: 'map' }; g.screen = 'pick'; }
  else g.screen = 'map';
}
export function pickDeckCard(g, deckIdx) {
  const p = g.pick; if (!p) return;
  const inst = g.deck[deckIdx]; if (!inst) return;
  if (p.mode === 'upgrade') { inst.up = true; log(g, `Upgraded ${cardOf(inst).name}.`); }
  if (p.mode === 'remove') { log(g, `Removed ${cardOf(inst).name} from the deck.`); g.deck.splice(deckIdx, 1); }
  g.pick = null; g.screen = p.returnTo; g.sfx.push('buy');
}
function endRun(g, won) {
  g.over = { won, chapter: g.chapter, rooms: g.stats.rooms, burned: g.stats.burned, kills: g.stats.kills };
  g.meta.burned += g.stats.burned;
  if (won) g.meta.wins++;
  g.meta.bestChapter = Math.max(g.meta.bestChapter, g.chapter);
  store.set('meta', g.meta);
  g.screen = 'over';
  g.sfx.push(won ? 'victory' : 'defeat');
}
export { CHAPTERS };
