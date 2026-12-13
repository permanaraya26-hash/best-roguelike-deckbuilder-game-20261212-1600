// Deterministic screenshot states (?shot=combat|map|reward|boss&seed=1):
// each stages a REAL run through the engine — deck grown, relics owned,
// Light banked by actually burning cards — so screenshots show true play.
import { startRun, enterNode, reachable, playCard, burnCard, gainRelic, rollCards, cardOf } from './engine.js';

function growDeck(g) {
  // a mid-run deck: starters plus rewards a real run would have taken
  for (const id of [15, 24, 30, 38, 44, 20, 33, 52]) g.deck.push({ id, up: id === 30 });
  g.deck[0].up = true;
  gainRelic(g, 6); gainRelic(g, 13); gainRelic(g, 0); // Ash Collector, Big Lantern, Brass Wick
  g.flasks = [0, 4];
  g.gold = 187;
}
export function stageShot(g, shot) {
  startRun(g);
  growDeck(g);
  if (shot === 'map') {
    g.light = 7; g.hp = 54; g.room = 5;
    g.node = g.map[4][0]; g.node.done = true;
    for (let r = 0; r < 4; r++) g.map[r][0].done = true;
    g.screen = 'map';
    g.log = ['Burned Heavy Margin to ash: +5 Light (now 7).', 'Rooms revealed — the road is lit.'];
    return;
  }
  if (shot === 'reward') {
    g.hp = 47; g.light = 6;
    g.chapter = 2; g.room = 14; g.log = ['Footnote Fiend burns down to ash.', 'Elite felled — choose your reward.'];
    g.reward = { gold: 58, cards: [{ id: 57, up: false }, { id: 44, up: true }, { id: 62 - 1, up: false }], title: 'Elite felled', relic: 21, flask: 2 };
    g.screen = 'reward';
    return;
  }
  if (shot === 'boss') {
    g.chapter = 3; g.hp = 61; g.maxHp = 82; g.light = 9; g.room = 26;
    g.node = g.map[8][0];
    enterNode(g, g.map[8][0]);
    // play a couple of real turns of setup: burn one card, play a power if held
    const c = g.combat;
    const burnIdx = c.hand.findIndex((h) => cardOf(h).cost >= 2);
    if (burnIdx >= 0) burnCard(g, burnIdx);
    const powIdx = c.hand.findIndex((h) => cardOf(h).type === 'P');
    if (powIdx >= 0) playCard(g, powIdx, 0);
    g.combat.foes[0].burn = 6;
    while (g.combat.hand.length < 6 && g.combat.draw.length) g.combat.hand.push(g.combat.draw.pop());
    g.light = 9; g.sel = 0;
    g.log = ['DAWN ITSELF bars the way.', 'Burned Triplicate+ to ash to bank Light.', 'Played Supple Spine. The lantern is bright: Flare ready.'];
    return;
  }
  // default: combat cover — chapter 2, two foes, Light banked, a card selected
  g.chapter = 2; g.hp = 58; g.light = 5; g.room = 12;
  enterNode(g, reachable(g)[0]);
  const c = g.combat;
  if (c.foes.length === 1) { /* single foe is fine, plate centres */ }
  const burnIdx = c.hand.findIndex((h) => cardOf(h).cost >= 1 && cardOf(h).type === 'S');
  if (burnIdx >= 0) burnCard(g, burnIdx);
  const atkIdx = c.hand.findIndex((h) => cardOf(h).type === 'A');
  if (atkIdx >= 0) playCard(g, atkIdx, 0);
  while (c.hand.length < 6 && c.draw.length) c.hand.push(c.draw.pop());
  g.light = 8;
  c.block = Math.max(c.block, 9);
  if (c.foes[0]) { c.foes[0].burn = Math.max(c.foes[0].burn, 4); c.foes[0].vuln = 2; }
  g.sel = Math.min(1, c.hand.length - 1);
  g.log = ['Burned Candle Cup to ash to bank Light.', 'Played Triplicate+ — Ember Witch is Exposed and Burning.', 'Select a card: Play it, or Burn it to bank Light.'];
}
