// EMBERLEDGER entry: canvas loop, mouse + keyboard input, ?shot= staging.
// No network: every module is a local file under game/.
import { newGame, startRun, enterNode, playCard, burnCard, flare, endTurn, useFlask,
  takeRewardCard, chooseEvent, restHeal, mapWarmth, buyShop, pickDeckCard, cardOf } from './engine.js';
import { render, W, H } from './render.js';
import { seedFromUrl } from './random.js';
import { stageShot } from './shots.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
let g = newGame(seedFromUrl());
const params = new URLSearchParams(location.search);
if (params.get('shot')) stageShot(g, params.get('shot'));
window.__ember = g; // for headless play-tests

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
}
addEventListener('resize', resize); resize();

function act(action, data) {
  g.msg = action === 'card' ? g.msg : '';
  switch (action) {
    case 'start': startRun(g); break;
    case 'again': { const seed = (Date.now() % 1000000000); g = newGame(seed); window.__ember = g; startRun(g); break; }
    case 'node': enterNode(g, data); break;
    case 'shortcut': enterNode(g, data, true); break;
    case 'warmth': mapWarmth(g); break;
    case 'card': g.sel = g.sel === data ? -1 : data; sfx('turn'); break;
    case 'playSel': if (g.sel >= 0) playCard(g, g.sel, 0); break;
    case 'burnSel': if (g.sel >= 0) burnCard(g, g.sel); break;
    case 'foe':
      if (g.sel >= 0) playCard(g, g.sel, data);
      else { g.msg = 'Select a card first (click it or press its number), then click a foe.'; }
      break;
    case 'flare': flare(g); break;
    case 'endTurn': endTurn(g); break;
    case 'flask': useFlask(g, data, 0); break;
    case 'rewardCard': takeRewardCard(g, data); break;
    case 'rewardSkip': takeRewardCard(g, -1); break;
    case 'eventChoice': chooseEvent(g, data); break;
    case 'restHeal': restHeal(g); break;
    case 'restUpgrade': g.pick = { mode: 'upgrade', returnTo: 'map' }; g.screen = 'pick'; break;
    case 'buyCard': buyShop(g, 'card', data); break;
    case 'buyRelic': buyShop(g, 'relic'); break;
    case 'buyFlask': buyShop(g, 'flask'); break;
    case 'buyRemove':
      if (g.gold >= g.shop.removePrice) {
        g.gold -= g.shop.removePrice; g.shop.removed = true;
        g.pick = { mode: 'remove', returnTo: 'shop' }; g.screen = 'pick';
      }
      break;
    case 'leaveShop': g.shop = null; g.screen = 'map'; break;
    case 'pickCard': pickDeckCard(g, data); break;
    case 'pickCancel': g.screen = g.pick?.returnTo || 'map'; g.pick = null; break;
    case 'deck': g.overlay = 'deck'; break;
    case 'help': g.overlay = 'help'; break;
    case 'relicInfo': g.overlay = `relic:${data}`; break;
    case 'closeOverlay': g.overlay = null; break;
    case 'mute': toggleMute(); break;
  }
  for (const name of g.sfx.splice(0)) sfx(name);
  status.textContent = `${g.screen}. HP ${g.hp} of ${g.maxHp}. Light ${g.light}. ${g.log[g.log.length - 1] || ''}`;
}
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
function hitAt(x, y) {
  const hits = g._hits || [];
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
canvas.addEventListener('mousemove', (e) => { const p = toGame(e); g.hover = hitAt(p.x, p.y); canvas.style.cursor = g.hover ? 'pointer' : 'default'; });
canvas.addEventListener('click', (e) => { const p = toGame(e); const h = hitAt(p.x, p.y); if (h) act(h.action, h.data); });
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const p = toGame(e); const h = hitAt(p.x, p.y);
  if (h?.action === 'card') { g.sel = h.data; act('burnSel', null); } // right-click a card = burn it
});
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'escape') { if (g.overlay) act('closeOverlay'); else g.sel = -1; return; }
  if (k === 'm') { act('mute'); return; }
  if (k === 'd' && g.screen !== 'title') { g.overlay = g.overlay === 'deck' ? null : 'deck'; return; }
  if (k === '?' || k === 'h') { g.overlay = g.overlay === 'help' ? null : 'help'; return; }
  if (g.overlay) return;
  if (g.screen === 'title' && (k === 'enter' || k === ' ')) { act('start'); return; }
  if (g.screen === 'over' && k === 'enter') { act('again'); return; }
  if (g.screen === 'combat') {
    if (/^[1-9]$/.test(k)) { const i = Number(k) - 1; if (i < g.combat.hand.length) act('card', i); }
    else if (k === 'enter' && g.sel >= 0) act('playSel');
    else if (k === 'b' && g.sel >= 0) act('burnSel');
    else if (k === 'f') act('flare');
    else if (k === 'e' || k === ' ') { e.preventDefault(); act('endTurn'); }
    else if (k === 'q') act('flask', 0);
    else if (k === 'w') act('flask', 1);
    else if (k === 'r') act('flask', 2);
  } else if (g.screen === 'reward' && /^[1-3]$/.test(k)) act('rewardCard', Number(k) - 1);
  else if (g.screen === 'event' && /^[1-3]$/.test(k)) act('eventChoice', Number(k) - 1);
  else if (g.screen === 'map' && /^[1-9]$/.test(k)) {
    const nodes = (g._hits || []).filter((h) => h.action === 'node');
    const h = nodes[Number(k) - 1];
    if (h) act('node', h.data);
  }
});
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (const f of g.fx) f.t += dt;
  if (g.combat) for (const foe of g.combat.foes) foe.shake = Math.max(0, foe.shake - dt * 3);
  render(g, ctx, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
