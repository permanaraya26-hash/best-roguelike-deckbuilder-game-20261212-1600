// EMBERLEDGER renderer: one 1280x800 canvas, all art drawn in code.
// Every frame rebuilds g._hits (clickable regions) for input.js.
import { CARDS, RELICS, FLASKS, CHAPTERS, COUNTS, cardText } from './data.js';
import { cardOf, reachable, shortcutTargets, revealed, intentText, flareCost, lightCap, REVEAL_AT, SHORTCUT_COST } from './engine.js';
import { isMuted } from './audio.js';

export const W = 1280, H = 800;
const INK = '#14101e', PAPER = '#f3e5c3', GOLD = '#ffb347', DIM = '#b8a888';
const RARITY = { S: '#8a93a6', C: '#c9b48a', U: '#5ec8d8', R: '#ffb347' };
const TYPE_ICON = { A: '⚔', S: '🛡', P: '✦' };
const NODE_ICON = { combat: '⚔', elite: '☠', boss: '♛', event: '?', rest: '☾', shop: '⚖', treasure: '◆' };
const NODE_NAME = { combat: 'Fight', elite: 'Elite', boss: 'BOSS', event: 'Event', rest: 'Rest', shop: 'Shop', treasure: 'Treasure' };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size = 16, color = PAPER, align = 'left', font = 'Georgia, serif', bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, lh, size, color, align = 'left') {
  ctx.font = `${size}px Georgia, serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { text(ctx, line.trim(), x, yy, size, color, align); yy += lh; line = ''; }
    line += w + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, size, color, align);
  return yy + lh;
}
function hit(g, x, y, w, h, action, data) { g._hits.push({ x, y, w, h, action, data }); }
function button(g, ctx, x, y, w, h, label, action, data, opts = {}) {
  const hov = g.hover && g.hover.action === action && JSON.stringify(g.hover.data) === JSON.stringify(data);
  ctx.fillStyle = opts.disabled ? '#2a2438' : hov ? '#6b4a1f' : opts.hot ? '#7a4a12' : '#3a2f22';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = opts.disabled ? '#4a4258' : GOLD; ctx.lineWidth = hov ? 3 : 1.5; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 6, opts.size || 17, opts.disabled ? '#776f88' : PAPER, 'center', 'Georgia, serif', true);
  if (!opts.disabled) hit(g, x, y, w, h, action, data);
}
function bar(ctx, x, y, w, h, frac, color, bg = '#2a2438') {
  ctx.fillStyle = bg; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x, y, Math.max(h, w * Math.max(0, Math.min(1, frac))), h, h / 2); ctx.fill();
}
function background(g, ctx, t) {
  const hue = CHAPTERS[g.chapter - 1].hue;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, `hsl(${hue} 38% 10%)`); grad.addColorStop(0.6, INK); grad.addColorStop(1, '#0d0a14');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // drifting embers, deterministic in t
  for (let i = 0; i < 70; i++) {
    const x = ((i * 173.3 + t * (6 + (i % 5) * 3)) % (W + 40)) - 20;
    const y = H - ((i * 97.7 + t * (14 + (i % 7) * 4)) % (H + 40));
    ctx.fillStyle = `hsla(${28 + (i % 4) * 8} 95% ${55 + (i % 3) * 12}% / ${0.25 + (i % 4) * 0.14})`;
    ctx.beginPath(); ctx.arc(x, y, 1.4 + (i % 3), 0, 7); ctx.fill();
  }
  // ledger ruling lines
  ctx.strokeStyle = 'rgba(243,229,195,0.045)'; ctx.lineWidth = 1;
  for (let y = 64; y < H; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,120,90,0.10)';
  ctx.beginPath(); ctx.moveTo(56, 0); ctx.lineTo(56, H); ctx.stroke();
}
function lantern(ctx, x, y, light, cap, scale = 1) {
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 90 * scale);
  glow.addColorStop(0, `rgba(255,180,80,${0.25 + Math.min(0.5, light * 0.05)})`);
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 90 * scale, 0, 7); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5 * scale;
  rr(ctx, x - 15 * scale, y - 24 * scale, 30 * scale, 48 * scale, 8 * scale); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y - 32 * scale, 8 * scale, Math.PI, 0); ctx.stroke();
  const fh = (10 + Math.min(26, light * 2.4)) * scale;
  const fg = ctx.createLinearGradient(x, y + 16 * scale, x, y + 16 * scale - fh);
  fg.addColorStop(0, '#ff7a2a'); fg.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(x - 7 * scale, y + 16 * scale);
  ctx.quadraticCurveTo(x - 8 * scale, y + 16 * scale - fh * 0.6, x, y + 16 * scale - fh);
  ctx.quadraticCurveTo(x + 8 * scale, y + 16 * scale - fh * 0.6, x + 7 * scale, y + 16 * scale);
  ctx.closePath(); ctx.fill();
}
function topBar(g, ctx) {
  ctx.fillStyle = 'rgba(10,8,16,0.82)'; ctx.fillRect(0, 0, W, 54);
  ctx.strokeStyle = 'rgba(255,179,71,0.35)'; ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();
  text(ctx, 'EMBERLEDGER', 22, 36, 22, GOLD, 'left', 'Georgia, serif', true);
  // HP
  text(ctx, `♥ ${g.hp}/${g.maxHp}`, 250, 36, 19, g.hp <= g.maxHp * 0.3 ? '#ff8a7a' : PAPER, 'left', 'Georgia, serif', true);
  bar(ctx, 348, 22, 150, 13, g.hp / g.maxHp, g.hp <= g.maxHp * 0.3 ? '#e05252' : '#7ec86a');
  text(ctx, `⛁ ${g.gold} gold`, 522, 36, 18, '#ffd27a');
  lantern(ctx, 660, 27, g.light, lightCap(g), 0.55);
  text(ctx, `Light ${g.light}/${lightCap(g)}`, 684, 36, 18, GOLD, 'left', 'Georgia, serif', true);
  text(ctx, `Deck ${g.deck.length}`, 812, 36, 17, DIM);
  text(ctx, `${CHAPTERS[g.chapter - 1].name.split('—')[0]} · room ${g.room}`, 900, 36, 16, DIM);
  button(g, ctx, 1086, 10, 84, 34, 'Deck (D)', 'deck', null, { size: 14 });
  button(g, ctx, 1178, 10, 40, 34, '?', 'help', null, { size: 16 });
  button(g, ctx, 1226, 10, 40, 34, isMuted() ? '✕' : '♪', 'mute', null, { size: 16 });
  // relic strip
  g.relics.forEach((id, i) => {
    const x = 22 + i * 34, y = 64;
    ctx.fillStyle = '#2e2440'; rr(ctx, x, y, 30, 30, 8); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, '◆', x + 15, y + 21, 15, GOLD, 'center');
    hit(g, x, y, 30, 30, 'relicInfo', id);
  });
  if (g.msg) {
    ctx.fillStyle = 'rgba(90,26,26,0.92)'; rr(ctx, 340, 62, 600, 34, 9); ctx.fill();
    text(ctx, g.msg, 640, 84, 16, '#ffd9d0', 'center');
  }
}
function logBox(g, ctx, x, y, w, n = 5) {
  ctx.fillStyle = 'rgba(10,8,16,0.55)'; rr(ctx, x, y, w, 22 * n + 14, 10); ctx.fill();
  g.log.slice(-n).forEach((s, i) => text(ctx, s, x + 12, y + 24 + i * 22, 14.5, i === Math.min(n, g.log.length) - 1 ? PAPER : DIM));
}
export function drawCard(g, ctx, inst, x, y, w, opts = {}) {
  const card = cardOf(inst), h = w * 1.42;
  const sel = opts.selected, hov = opts.hover;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h); x = 0; y = 0; }
  ctx.shadowColor = sel ? 'rgba(255,170,60,0.9)' : 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = sel ? 26 : 12; ctx.shadowOffsetY = 6;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#f7ead0'); grad.addColorStop(1, '#e3cfa3');
  ctx.fillStyle = grad; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = sel ? GOLD : RARITY[card.rarity]; ctx.lineWidth = sel ? 4 : 2.5; ctx.stroke();
  // art window
  const ah = h * 0.34;
  const ag = ctx.createLinearGradient(x, y + 34, x, y + 34 + ah);
  const hue = card.type === 'A' ? 16 : card.type === 'S' ? 205 : 275;
  ag.addColorStop(0, `hsl(${hue} 55% 30%)`); ag.addColorStop(1, `hsl(${hue + 24} 70% 16%)`);
  ctx.fillStyle = ag; rr(ctx, x + 8, y + 36, w - 16, ah, 8); ctx.fill();
  text(ctx, TYPE_ICON[card.type], x + w / 2, y + 36 + ah * 0.72, w * 0.34, 'rgba(255,240,210,0.92)', 'center');
  if (card.fx.burn || card.fx.light) text(ctx, '🔥', x + w - 24, y + 58, 19, GOLD, 'center');
  // cost orb
  ctx.fillStyle = opts.unaffordable ? '#8a4a4a' : '#2e5f8a';
  ctx.beginPath(); ctx.arc(x + 19, y + 19, 16, 0, 7); ctx.fill();
  ctx.strokeStyle = '#f7ead0'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(card.cost), x + 19, y + 26, 19, '#fff', 'center', 'Georgia, serif', true);
  text(ctx, card.name, x + 40, y + 26, Math.min(16.5, w * 0.115), '#2a1f14', 'left', 'Georgia, serif', true);
  text(ctx, `${card.type === 'A' ? 'Attack' : card.type === 'S' ? 'Skill' : 'Power'} · ${{ S: 'Starter', C: 'Common', U: 'Uncommon', R: 'Rare' }[card.rarity]}${card.up ? ' · upgraded' : ''}`,
    x + w / 2, y + 36 + ah + 17, 12, '#6b573a', 'center');
  wrap(ctx, cardText(card), x + 11, y + 36 + ah + 38, w - 22, 17, 13.5, '#332619');
  text(ctx, `burns for ${card.cost + 2} Light`, x + w / 2, y + h - 10, 11.5, '#a05a1e', 'center');
  ctx.restore();
  return h;
}
function drawFoe(ctx, f, x, y, scale, t) {
  const hue = f.def.hue, s = scale * (f.def.boss ? 1.55 : f.elite ? 1.18 : 1);
  const bob = Math.sin(t * 2 + f.def.id) * 4;
  const shake = f.shake > 0 ? (Math.random() - 0.5) * 10 * f.shake : 0;
  x += shake; y += bob;
  f._x = x; f._y = y;
  // shadow + body: layered cloak/blob with glyph-specific crest
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(x, y + 78 * s, 58 * s, 13 * s, 0, 0, 7); ctx.fill();
  const bg = ctx.createLinearGradient(x, y - 80 * s, x, y + 80 * s);
  bg.addColorStop(0, `hsl(${hue} 45% 38%)`); bg.addColorStop(1, `hsl(${hue} 55% 16%)`);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(x - 52 * s, y + 76 * s);
  ctx.quadraticCurveTo(x - 60 * s, y - 30 * s, x - 26 * s, y - 62 * s);
  ctx.quadraticCurveTo(x, y - 84 * s, x + 26 * s, y - 62 * s);
  ctx.quadraticCurveTo(x + 60 * s, y - 30 * s, x + 52 * s, y + 76 * s);
  ctx.quadraticCurveTo(x, y + 60 * s, x - 52 * s, y + 76 * s);
  ctx.fill();
  ctx.strokeStyle = `hsl(${hue} 70% 62%)`; ctx.lineWidth = 2; ctx.stroke();
  // crest by archetype
  ctx.fillStyle = `hsl(${hue} 75% 66%)`;
  if (f.def.boss) { // crown
    ctx.beginPath();
    for (let i = 0; i < 5; i++) { const cx = x - 34 * s + i * 17 * s; ctx.moveTo(cx, y - 74 * s); ctx.lineTo(cx + 8 * s, y - 102 * s); ctx.lineTo(cx + 16 * s, y - 74 * s); }
    ctx.fill();
  } else if (f.def.arch === 'hexer' || f.def.arch === 'spiker') {
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + d * 24 * s, y - 66 * s);
      ctx.quadraticCurveTo(x + d * 52 * s, y - 96 * s, x + d * 44 * s, y - 58 * s); ctx.fill();
    }
  } else if (f.def.arch === 'guard') {
    rr(ctx, x - 34 * s, y - 88 * s, 68 * s, 20 * s, 8 * s); ctx.fill();
  } else if (f.def.arch === 'swarm') {
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + d * 52 * s, y - 20 * s, 26 * s, 11 * s, d * 0.6, 0, 7); ctx.fill(); }
  }
  // eyes
  const ey = y - 34 * s;
  for (const d of [-1, 1]) {
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.ellipse(x + d * 17 * s, ey, 7.5 * s, 10 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a0f0f';
    ctx.beginPath(); ctx.arc(x + d * 17 * s, ey + 2 * s, 3.4 * s, 0, 7); ctx.fill();
  }
  // mouth / fangs
  ctx.strokeStyle = 'rgba(255,233,168,0.85)'; ctx.lineWidth = 2.4 * s;
  ctx.beginPath(); ctx.arc(x, y - 8 * s, 16 * s, 0.25, Math.PI - 0.25); ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(x + d * 11 * s, y - 2 * s); ctx.lineTo(x + d * 14 * s, y + 9 * s); ctx.lineTo(x + d * 6 * s, y + 1 * s); ctx.fill();
  }
  // claws
  ctx.strokeStyle = `hsl(${hue} 60% 70%)`; ctx.lineWidth = 3.4 * s;
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(x + d * (46 + i * 4) * s, y + (18 + i * 12) * s);
    ctx.lineTo(x + d * (66 + i * 4) * s, y + (26 + i * 12) * s); ctx.stroke();
  }
  if (f.burn > 0) { // flame pips
    for (let i = 0; i < Math.min(6, f.burn); i++) text(ctx, '🔥', x - 40 * s + i * 16 * s, y + 58 * s, 15, GOLD, 'center');
  }
}
function foePlate(g, ctx, f, x, y, w) {
  ctx.fillStyle = 'rgba(10,8,16,0.78)'; rr(ctx, x - w / 2, y, w, 74, 10); ctx.fill();
  ctx.strokeStyle = f.def.boss ? GOLD : 'rgba(243,229,195,0.3)'; ctx.lineWidth = f.def.boss ? 2 : 1; ctx.stroke();
  text(ctx, f.name + (f.elite ? ' ★' : ''), x, y + 21, f.def.boss ? 17 : 15.5, f.def.boss ? GOLD : PAPER, 'center', 'Georgia, serif', true);
  bar(ctx, x - w / 2 + 12, y + 29, w - 24, 12, f.hp / f.maxHp, '#e05252');
  text(ctx, `${Math.max(0, f.hp)}/${f.maxHp}`, x, y + 40, 12.5, '#fff', 'center', 'Georgia, serif', true);
  const bits = [];
  if (f.block) bits.push(`🛡${f.block}`);
  if (f.burn) bits.push(`🔥Burn ${f.burn}`);
  if (f.vuln) bits.push(`Exposed ${f.vuln}`);
  if (f.weak) bits.push(`Dimmed ${f.weak}`);
  if (f.str) bits.push(`Str ${f.str > 0 ? '+' : ''}${f.str}`);
  text(ctx, bits.join('  ') || '—', x, y + 60, 13, DIM, 'center');
  // intent badge
  const label = `intent: ${intentText(f)}`;
  ctx.font = 'bold 15px Georgia, serif';
  const iw = ctx.measureText(label).width + 26;
  ctx.fillStyle = f.intent.kind.includes('atk') || f.intent.kind === 'heavy' || f.intent.kind === 'multi' || f.intent.kind === 'leech' ? '#6e2222' : '#274a63';
  rr(ctx, x - iw / 2, y - 196, iw, 30, 15); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, label, x, y - 176, 15, '#fff', 'center', 'Georgia, serif', true);
}
function keeper(ctx, x, y, t, light) {
  const bob = Math.sin(t * 1.8) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(x, y + 92, 56, 12, 0, 0, 7); ctx.fill();
  const cg = ctx.createLinearGradient(x, y - 80, x, y + 92);
  cg.addColorStop(0, '#4a3a6e'); cg.addColorStop(1, '#241a3d');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(x - 46, y + 90); ctx.quadraticCurveTo(x - 54, y - 20, x - 24, y - 58);
  ctx.quadraticCurveTo(x, y - 82, x + 24, y - 58);
  ctx.quadraticCurveTo(x + 54, y - 20, x + 46, y + 90);
  ctx.quadraticCurveTo(x, y + 74, x - 46, y + 90); ctx.fill();
  ctx.strokeStyle = '#9a86d8'; ctx.lineWidth = 2; ctx.stroke();
  // hood + face
  ctx.fillStyle = '#171126'; ctx.beginPath(); ctx.arc(x, y - 52 + bob, 27, 0, 7); ctx.fill();
  ctx.fillStyle = '#f0d7b8'; ctx.beginPath(); ctx.arc(x, y - 48 + bob, 18, 0, 7); ctx.fill();
  ctx.fillStyle = '#241a3d';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(x + d * 7, y - 50 + bob, 2.6, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y - 40 + bob, 7, 0.3, Math.PI - 0.3); ctx.stroke();
  // scarf + ledger under arm
  ctx.fillStyle = '#c8542e'; rr(ctx, x - 22, y - 30 + bob, 44, 13, 6); ctx.fill();
  ctx.fillStyle = '#6e4a22'; rr(ctx, x - 52, y + 6, 34, 46, 4); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, '✦', x - 35, y + 36, 19, GOLD, 'center');
  // raised lantern arm
  ctx.strokeStyle = '#4a3a6e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 34, y - 6); ctx.lineTo(x + 74, y - 44 + bob); ctx.stroke();
  lantern(ctx, x + 82, y - 58 + bob, light, 12, 0.95);
}

// ---------- screens ----------
function titleScreen(g, ctx, t) {
  text(ctx, 'EMBERLEDGER', 640, 128, 84, GOLD, 'center', 'Georgia, serif', true);
  text(ctx, 'every card you burn to ash banks Light for the road ahead', 640, 168, 24, PAPER, 'center');
  text(ctx, `${COUNTS.cards} cards (${COUNTS.forms} forms) · ${COUNTS.relics} relics · ${COUNTS.foes} foes · ${COUNTS.bosses} bosses · ${COUNTS.events} events · ${COUNTS.flasks} flasks · ${COUNTS.rooms} rooms a run`,
    640, 204, 19, DIM, 'center');
  keeper(ctx, 640, 356, t, 8);
  // fanned sample cards
  const sample = [CARDS[44], CARDS[24], CARDS[56], CARDS[35], CARDS[16]];
  sample.forEach((c, i) => {
    drawCard(g, ctx, { id: c.id, up: i === 2 }, 640 + (i - 2) * 148 - 66, 492 + Math.abs(i - 2) * 14, 132, { angle: (i - 2) * 0.07 });
  });
  text(ctx, `Play with Energy — or BURN a card: gone for the fight, but it banks Light that reveals rooms at ${REVEAL_AT}+,`, 640, 462, 16, PAPER, 'center');
  text(ctx, 'buys map shortcuts, warms you at camp, and fuels the Flare. Three chapters, a boss at the end of each.', 640, 486, 16, PAPER, 'center');
  button(g, ctx, 520, 700, 240, 56, '▶  Open the ledger', 'start', null, { hot: true, size: 20 });
  if (g.meta.runs) text(ctx, `runs ${g.meta.runs} · wins ${g.meta.wins} · best chapter ${g.meta.bestChapter} · cards burned all-time ${g.meta.burned}`, 640, 782, 14, DIM, 'center');
  text(ctx, 'mouse + keys 1–9 · B burn · F flare · E end turn · D deck · ? help', 640, 436, 14.5, DIM, 'center');
}
function mapScreen(g, ctx, t) {
  const reach = reachable(g), shortcuts = shortcutTargets(g);
  text(ctx, CHAPTERS[g.chapter - 1].name, 470, 96, 27, GOLD, 'center', 'Georgia, serif', true);
  text(ctx, g.node ? 'Choose the next room — gold ring = Light shortcut (skip a row)' : 'Choose your first room', 470, 122, 16, DIM, 'center');
  const x0 = 120, x1 = 820, yTop = 168, yBot = 726;
  const pos = (n) => ({ x: x0 + n.x * (x1 - x0), y: yBot - (n.row / 8) * (yBot - yTop) });
  // edges
  for (const row of g.map) for (const n of row) for (const c of n.next) {
    const a = pos(n), b = pos(g.map[n.row + 1][c]);
    const active = g.node === n && reach.includes(g.map[n.row + 1][c]);
    ctx.strokeStyle = active ? 'rgba(255,179,71,0.85)' : 'rgba(243,229,195,0.20)';
    ctx.lineWidth = active ? 3 : 1.6;
    ctx.setLineDash(n.done ? [] : [5, 6]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const row of g.map) for (const n of row) {
    const { x, y } = pos(n);
    const isReach = reach.includes(n), isShort = shortcuts.includes(n);
    const seen = revealed(g, n);
    const r = n.type === 'boss' ? 30 : 23;
    if (isReach || isShort) {
      ctx.fillStyle = `rgba(255,179,71,${0.16 + 0.1 * Math.sin(t * 4)})`;
      ctx.beginPath(); ctx.arc(x, y, r + 11, 0, 7); ctx.fill();
    }
    ctx.fillStyle = n.done ? '#4a4258' : n.type === 'boss' ? '#6e2222' : n.type === 'elite' ? '#5a2a4a' : '#2e2440';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    if (isShort && !isReach) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(x, y, r + 7, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    ctx.strokeStyle = isShort ? GOLD : isReach ? '#ffe9a8' : 'rgba(243,229,195,0.45)';
    ctx.lineWidth = isReach || isShort ? 3 : 1.6; ctx.stroke();
    text(ctx, n.done ? '✓' : seen ? NODE_ICON[n.type] : '?', x, y + 8, n.type === 'boss' ? 26 : 21,
      n.done ? DIM : seen ? PAPER : '#776f88', 'center', 'Georgia, serif', true);
    if (seen && !n.done) text(ctx, NODE_NAME[n.type], x, y + r + 17, 12.5, isReach || isShort ? GOLD : DIM, 'center');
    if (isReach) hit(g, x - r - 6, y - r - 6, (r + 6) * 2, (r + 6) * 2, 'node', n);
    if (isShort && !isReach) hit(g, x - r - 6, y - r - 6, (r + 6) * 2, (r + 6) * 2, 'shortcut', n);
  }
  if (g.node) { const p = pos(g.node); text(ctx, '▲ you', p.x, p.y - 34, 14, GOLD, 'center', 'Georgia, serif', true); }
  // side panel
  const px = 872;
  ctx.fillStyle = 'rgba(10,8,16,0.72)'; rr(ctx, px, 140, 384, 430, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.35)'; ctx.stroke();
  lantern(ctx, px + 52, 196, g.light, lightCap(g), 0.8);
  text(ctx, `Light ${g.light} / ${lightCap(g)}`, px + 92, 190, 22, GOLD, 'left', 'Georgia, serif', true);
  text(ctx, g.light >= REVEAL_AT ? 'Rooms revealed — the road is lit.' : `At ${REVEAL_AT}+ Light, fogged rooms reveal.`, px + 92, 216, 14.5, DIM);
  const rules = [
    '🔥 Burn cards in combat to bank Light.',
    `✦ Flare (F): scorch all foes for ${flareCost(g)} Light.`,
    `➤ Shortcut: skip a row for ${SHORTCUT_COST} Light.`,
    '☾ Lantern warmth: heal 8 for 3 Light.',
    '♛ Boss ends each chapter; 3 chapters win.',
  ];
  rules.forEach((s, i) => text(ctx, s, px + 24, 262 + i * 30, 16, PAPER));
  button(g, ctx, px + 24, 428, 336, 44, '☾ Lantern warmth — heal 8 (3 Light)', 'warmth', null,
    { disabled: g.light < 3 || g.hp >= g.maxHp, size: 16 });
  text(ctx, `Deck ${g.deck.length} cards · ${g.relics.length} relics · ${g.flasks.length} flasks`, px + 24, 508, 15, DIM);
  text(ctx, `Burned this run: ${g.stats.burned} · foes felled: ${g.stats.kills}`, px + 24, 534, 15, DIM);
  logBox(g, ctx, px, 586, 384, 5);
}
function combatScreen(g, ctx, t) {
  const c = g.combat;
  text(ctx, c.kind === 'boss' ? '♛ BOSS' : c.kind === 'elite' ? '☠ ELITE' : `Turn ${c.turn}`, 640, 92, 19, c.kind === 'combat' ? DIM : GOLD, 'center', 'Georgia, serif', true);
  // player
  keeper(ctx, 205, 330, t, g.light);
  ctx.fillStyle = 'rgba(10,8,16,0.78)'; rr(ctx, 96, 436, 218, 86, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(243,229,195,0.3)'; ctx.stroke();
  text(ctx, 'The Ledger-Keeper', 205, 460, 16, PAPER, 'center', 'Georgia, serif', true);
  bar(ctx, 112, 468, 186, 13, g.hp / g.maxHp, '#7ec86a');
  text(ctx, `${g.hp}/${g.maxHp}`, 205, 479, 12.5, '#fff', 'center', 'Georgia, serif', true);
  const pbits = [];
  if (c.block) pbits.push(`🛡 Ward ${c.block}`);
  if (c.str) pbits.push(`Str ${c.str > 0 ? '+' : ''}${c.str}`);
  if (c.dex) pbits.push(`Dex +${c.dex}`);
  if (c.thorns) pbits.push(`Thorns ${c.thorns}`);
  if (c.regen) pbits.push(`Regen ${c.regen}`);
  text(ctx, pbits.join('  ') || 'no Ward — play a Guard', 205, 504, 13.5, DIM, 'center');
  // foes
  const alive = c.foes;
  alive.forEach((f, i) => {
    const fx = alive.length === 1 ? 880 : alive.length === 2 ? 720 + i * 320 : 640 + i * 215;
    if (f.hp > 0) {
      drawFoe(ctx, f, fx, 322, 1, t);
      foePlate(g, ctx, f, fx, 424, 202);
      hit(g, fx - 80, 210, 160, 220, 'foe', i);
    } else {
      text(ctx, '✦ ash ✦', fx, 340, 17, DIM, 'center');
      f._x = fx; f._y = 322;
    }
  });
  // piles + energy + actions (left column under player / right)
  text(ctx, `Draw pile ${c.draw.length}`, 96, 556, 15, DIM);
  text(ctx, `Discard ${c.discard.length}`, 96, 580, 15, DIM);
  text(ctx, `Burned ${c.burned.length} 🔥`, 96, 604, 15, GOLD);
  // energy orb
  ctx.fillStyle = '#2e5f8a'; ctx.beginPath(); ctx.arc(150, 676, 40, 0, 7); ctx.fill();
  ctx.strokeStyle = '#bfe0ff'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `${c.energy}`, 150, 688, 34, '#fff', 'center', 'Georgia, serif', true);
  text(ctx, 'ENERGY', 150, 732, 12.5, DIM, 'center');
  button(g, ctx, 1052, 540, 204, 52, `🔥 FLARE (${flareCost(g)} Light)  F`, 'flare', null,
    { disabled: g.light < flareCost(g), hot: g.light >= flareCost(g), size: 16 });
  button(g, ctx, 1052, 604, 204, 56, 'End turn  (E) ▸', 'endTurn', null, { hot: true, size: 19 });
  // flasks
  g.flasks.forEach((id, i) => {
    const x = 1052 + i * 70, y = 676;
    ctx.fillStyle = '#274a63'; rr(ctx, x, y, 60, 60, 12); ctx.fill();
    ctx.strokeStyle = '#5ec8d8'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, '🧪', x + 30, y + 30, 24, PAPER, 'center');
    text(ctx, FLASKS[id].name.split(' ')[0], x + 30, y + 50, 11, PAPER, 'center');
    hit(g, x, y, 60, 60, 'flask', i);
  });
  if (g.flasks.length) text(ctx, 'flasks: click or Q/W/E', 1052, 756, 12.5, DIM);
  logBox(g, ctx, 356, 104, 560, 3);
  // hand
  const n = c.hand.length, cw = n > 7 ? 118 : 138;
  const totalW = n * (cw * 0.82);
  const startX = 640 - totalW / 2;
  c.hand.forEach((inst, i) => {
    const card = cardOf(inst);
    const sel = g.sel === i;
    const x = startX + i * cw * 0.82, y = sel ? 540 : 596;
    drawCard(g, ctx, inst, x, y, cw, { selected: sel, unaffordable: card.cost > c.energy });
    text(ctx, String(i + 1), x + cw / 2, y - 8, 14, sel ? GOLD : DIM, 'center', 'Georgia, serif', true);
    hit(g, x, y, cw, cw * 1.42, 'card', i);
  });
  if (g.sel >= 0 && c.hand[g.sel]) {
    const card = cardOf(c.hand[g.sel]);
    button(g, ctx, 430, 508, 190, 44, `▶ Play ${card.name.split(' ')[0]} (${card.cost}⚡)`, 'playSel', null,
      { disabled: card.cost > c.energy, hot: true, size: 16 });
    button(g, ctx, 640, 508, 220, 44, `🔥 Burn it (+${card.cost + 2} Light)  B`, 'burnSel', null, { size: 16 });
  } else {
    text(ctx, 'Click a card (or press 1–9), then Play it — or Burn it to bank Light for the road.', 640, 578, 15.5, DIM, 'center');
  }
}
function rewardScreen(g, ctx, t) {
  const r = g.reward;
  text(ctx, r.title.toUpperCase(), 640, 130, 44, GOLD, 'center', 'Georgia, serif', true);
  const bits = [];
  if (r.gold) bits.push(`+${r.gold} gold`);
  if (r.relic !== null && r.relic !== undefined) bits.push(`relic: ${RELICS[r.relic].name}`);
  if (r.flask !== null && r.flask !== undefined) bits.push(`flask: ${FLASKS[r.flask].name}`);
  text(ctx, bits.join('   ·   ') || 'the road continues', 640, 168, 19, PAPER, 'center');
  if (r.relic !== null && r.relic !== undefined) text(ctx, RELICS[r.relic].blurb, 640, 196, 15.5, DIM, 'center');
  text(ctx, 'Choose a card for your deck — or skip to keep it lean:', 640, 246, 18, PAPER, 'center');
  r.cards.forEach((inst, i) => {
    const x = 640 + (i - 1) * 232 - 92;
    drawCard(g, ctx, inst, x, 278, 184, {});
    hit(g, x, 278, 184, 184 * 1.42, 'rewardCard', i);
    text(ctx, `take (${i + 1})`, x + 92, 278 + 184 * 1.42 + 26, 15, DIM, 'center');
  });
  button(g, ctx, 540, 672, 200, 50, 'Skip card ▸', 'rewardSkip', null, { size: 17 });
}
function eventScreen(g, ctx, t) {
  const ev = g.event;
  ctx.fillStyle = 'rgba(10,8,16,0.8)'; rr(ctx, 290, 150, 700, 470, 18); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  lantern(ctx, 640, 226, g.light, lightCap(g), 0.9);
  text(ctx, ev.title, 640, 316, 34, GOLD, 'center', 'Georgia, serif', true);
  wrap(ctx, ev.text, 640, 356, 600, 26, 19, PAPER, 'center');
  ev.choices.forEach(([label], i) => {
    button(g, ctx, 390, 428 + i * 62, 500, 50, `${i + 1}.  ${label}`, 'eventChoice', i, { size: 17 });
  });
}
function restScreen(g, ctx) {
  text(ctx, '☾  A QUIET CAMP', 640, 170, 42, GOLD, 'center', 'Georgia, serif', true);
  text(ctx, 'The lantern burns low and kind. Choose one:', 640, 212, 19, PAPER, 'center');
  keeper(ctx, 640, 356, 0, g.light);
  button(g, ctx, 330, 520, 290, 64, `Rest — heal ${Math.round(g.maxHp * 0.3)} HP`, 'restHeal', null, { hot: true, size: 18 });
  button(g, ctx, 660, 520, 290, 64, 'Study — upgrade a card', 'restUpgrade', null, { size: 18 });
  text(ctx, `HP ${g.hp}/${g.maxHp} · Light ${g.light} (warmth on the map heals too)`, 640, 630, 16, DIM, 'center');
}
function shopScreen(g, ctx) {
  const s = g.shop;
  text(ctx, '⚖  THE WAX MARKET', 640, 116, 40, GOLD, 'center', 'Georgia, serif', true);
  text(ctx, `You carry ${g.gold} gold. Prices melt; decisions don\u2019t.`, 640, 150, 17, DIM, 'center');
  s.cards.forEach((item, i) => {
    const x = 150 + i * 196;
    if (!item.sold) { drawCard(g, ctx, item, x, 196, 168, {}); hit(g, x, 196, 168, 168 * 1.42, 'buyCard', i); }
    else { ctx.fillStyle = 'rgba(10,8,16,0.6)'; rr(ctx, x, 196, 168, 168 * 1.42, 12); ctx.fill(); text(ctx, 'SOLD', x + 84, 320, 22, DIM, 'center', 'Georgia, serif', true); }
    text(ctx, item.sold ? '—' : `⛁ ${item.price} gold`, x + 84, 196 + 168 * 1.42 + 28, 17, g.gold >= item.price ? '#ffd27a' : '#ff8a7a', 'center', 'Georgia, serif', true);
  });
  const rx = 150 + 4 * 196;
  ctx.fillStyle = 'rgba(10,8,16,0.8)'; rr(ctx, rx, 196, 210, 168 * 1.42, 12); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.stroke();
  if (s.relic.id !== null && !s.relic.sold) {
    text(ctx, '◆ RELIC', rx + 105, 240, 17, GOLD, 'center', 'Georgia, serif', true);
    wrap(ctx, RELICS[s.relic.id].name, rx + 105, 276, 190, 24, 20, PAPER, 'center');
    wrap(ctx, RELICS[s.relic.id].blurb, rx + 105, 340, 186, 21, 14.5, DIM, 'center');
    text(ctx, `⛁ ${s.relic.price} gold`, rx + 105, 196 + 168 * 1.42 - 18, 17, '#ffd27a', 'center', 'Georgia, serif', true);
    hit(g, rx, 196, 210, 168 * 1.42, 'buyRelic', null);
  } else text(ctx, s.relic.sold ? 'SOLD' : 'no relics left', rx + 105, 320, 18, DIM, 'center');
  button(g, ctx, 300, 560, 300, 54, s.flask.sold ? 'Flask sold' : `🧪 ${FLASKS[s.flask.id].name} — ${s.flask.price} gold`, 'buyFlask', null,
    { disabled: s.flask.sold, size: 16 });
  button(g, ctx, 640, 560, 340, 54, s.removed ? 'Removal used' : `✂ Remove a card — ${s.removePrice} gold`, 'buyRemove', null,
    { disabled: s.removed || g.gold < s.removePrice, size: 16 });
  if (s.flask && !s.flask.sold) text(ctx, FLASKS[s.flask.id].blurb, 450, 642, 14.5, DIM, 'center');
  button(g, ctx, 540, 676, 200, 52, 'Leave ▸', 'leaveShop', null, { hot: true, size: 18 });
}
function pickScreen(g, ctx) {
  text(ctx, g.pick.mode === 'upgrade' ? 'Choose a card to UPGRADE' : 'Choose a card to REMOVE', 640, 112, 32, GOLD, 'center', 'Georgia, serif', true);
  const cols = 6, cw = 150;
  g.deck.forEach((inst, i) => {
    const x = 640 - (cols * (cw + 18)) / 2 + (i % cols) * (cw + 18);
    const y = 146 + Math.floor(i / cols) * (cw * 1.42 + 18);
    const dim = g.pick.mode === 'upgrade' && inst.up;
    ctx.globalAlpha = dim ? 0.35 : 1;
    drawCard(g, ctx, inst, x, y, cw, {});
    ctx.globalAlpha = 1;
    if (!dim && y < 700) hit(g, x, y, cw, cw * 1.42, 'pickCard', i);
  });
  button(g, ctx, 560, 726, 160, 46, 'Cancel', 'pickCancel', null, { size: 16 });
}
function overScreen(g, ctx, t) {
  const o = g.over;
  lantern(ctx, 640, 240, o.won ? 12 : 0, 12, 1.6);
  text(ctx, o.won ? 'DAWN, ACCOUNTED FOR' : 'THE LEDGER CLOSES', 640, 400, 52, o.won ? GOLD : '#c9b48a', 'center', 'Georgia, serif', true);
  text(ctx, o.won
    ? 'Three chapters, three bosses — every burned card lit the way here.'
    : `You fell in ${CHAPTERS[o.chapter - 1].name}. The ash remembers the route.`, 640, 442, 19, PAPER, 'center');
  const stats = [
    `rooms visited ${o.rooms}`, `foes felled ${o.kills}`, `cards burned ${o.burned}`,
    `deck ${g.deck.length} cards`, `relics ${g.relics.length}`, `gold ${g.gold}`,
  ];
  text(ctx, stats.join('   ·   '), 640, 492, 18, DIM, 'center');
  text(ctx, `all-time: ${g.meta.runs} runs · ${g.meta.wins} wins · ${g.meta.burned} cards burned`, 640, 528, 15.5, DIM, 'center');
  button(g, ctx, 500, 580, 280, 58, '↻  New run (fresh seed)', 'again', null, { hot: true, size: 19 });
}
function overlay(g, ctx) {
  ctx.fillStyle = 'rgba(6,4,10,0.88)'; ctx.fillRect(0, 0, W, H);
  if (g.overlay === 'help') {
    text(ctx, 'HOW EMBERLEDGER PLAYS', 640, 110, 36, GOLD, 'center', 'Georgia, serif', true);
    const lines = [
      'Goal: cross 3 chapters (27 rooms), fell each chapter boss, reach dawn.',
      'Combat: you have 3 Energy and draw 5 each turn. Foes telegraph intents —',
      '⚔ attack, 🛡 Ward, ⬆ Strength, ✦ hex, ♥ drain. Ward blocks damage.',
      '🔥 THE SIGNATURE: select any card and BURN it (B). It is exhausted for',
      'the fight but banks Light = its cost + 2. Light persists between rooms.',
      `Spend Light: Flare (F, ${flareCost(g)} Light) scorches ALL foes; at ${REVEAL_AT}+ Light the`,
      `map reveals fogged rooms; ${SHORTCUT_COST} Light skips a map row; 3 Light heals 8 on the map.`,
      'Statuses: Burn ticks each foe turn, Exposed = +50% attack damage taken,',
      'Dimmed = -25% damage dealt. Powers stay for the whole combat.',
      'After fights: take 1 of 3 cards or skip. Elites and bosses drop relics.',
      'Rest to heal or upgrade; shops sell cards, a relic, a flask, removal.',
      'Keys: 1–9 select · Enter play · B burn · F flare · E end turn · Q/W/E flasks · D deck · M mute · Esc close.',
    ];
    lines.forEach((s, i) => text(ctx, s, 640, 168 + i * 34, 18.5, PAPER, 'center'));
  } else if (g.overlay === 'deck') {
    text(ctx, `YOUR DECK — ${g.deck.length} cards`, 640, 84, 32, GOLD, 'center', 'Georgia, serif', true);
    const sorted = g.deck.slice().sort((a, b) => cardOf(a).cost - cardOf(b).cost || cardOf(a).name.localeCompare(cardOf(b).name));
    const cols = 7, cw = 128;
    sorted.slice(0, 21).forEach((inst, i) => {
      const x = 640 - (cols * (cw + 14)) / 2 + (i % cols) * (cw + 14);
      const y = 116 + Math.floor(i / cols) * (cw * 1.42 + 14);
      drawCard(g, ctx, inst, x, y, cw, {});
    });
    if (sorted.length > 21) text(ctx, `…and ${sorted.length - 21} more`, 640, 716, 15, DIM, 'center');
    if (g.relics.length) text(ctx, 'Relics: ' + g.relics.map((id) => RELICS[id].name).join(' · '), 640, 748, 14.5, DIM, 'center');
  } else if (g.overlay?.startsWith('relic:')) {
    const r = RELICS[Number(g.overlay.split(':')[1])];
    text(ctx, `◆ ${r.name}`, 640, 330, 34, GOLD, 'center', 'Georgia, serif', true);
    text(ctx, r.blurb, 640, 378, 20, PAPER, 'center');
  }
  button(g, ctx, 560, 726, 160, 46, 'Close (Esc)', 'closeOverlay', null, { size: 16 });
}
export function render(g, ctx, t) {
  g._hits = [];
  background(g, ctx, t);
  if (g.screen === 'title') titleScreen(g, ctx, t);
  else {
    if (g.screen === 'map') mapScreen(g, ctx, t);
    else if (g.screen === 'combat') combatScreen(g, ctx, t);
    else if (g.screen === 'reward') rewardScreen(g, ctx, t);
    else if (g.screen === 'event') eventScreen(g, ctx, t);
    else if (g.screen === 'rest') restScreen(g, ctx);
    else if (g.screen === 'shop') shopScreen(g, ctx);
    else if (g.screen === 'pick') pickScreen(g, ctx);
    else if (g.screen === 'over') overScreen(g, ctx, t);
    topBar(g, ctx);
  }
  // floating combat text
  g.fx = g.fx.filter((f) => f.t < 1.1);
  for (const f of g.fx) {
    text(ctx, f.text, f.x, f.y - f.t * 46, 22, f.color, 'center', 'Georgia, serif', true);
  }
  if (g.overlay) overlay(g, ctx);
}
