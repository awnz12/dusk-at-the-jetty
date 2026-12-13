// Dusk at the Jetty — a complete fishing game in one evening.
// Hold to charge a cast, release to throw, strike when the bobber plunges,
// then reel the fish in keeping line tension in the green. Every catch is
// counted, logged and sold; coins buy better tackle before the sun sets.
import { Fish, pickSpecies, SPECIES, UPGRADES } from './fish.js';
import { JettyAudio } from './audio.js';
import {
  W, H, WATER_Y, drawSky, drawSea, drawJetty, drawFisher, drawFishShape,
  drawLineAndBobber, drawParticles, drawHud, drawPowerMeter, drawTension,
  drawHint, clamp, lerp,
} from './render.js';
import { drawTitle, drawCatchCard, drawLog, drawShop, drawDayEnd, drawHelp } from './panels.js';

const DAY_SECONDS = 210;
const TARGET = 300;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const rng = mulberry32(shot ? 20261213 : (Date.now() % 2147483647));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new JettyAudio();

const state = {
  mode: 'title', // title | aim | cast | wait | bite | reel | card | dayend
  overlay: null, // log | shop | help
  paused: false,
  t: 0,
  dayLeft: DAY_SECONDS,
  day01: 0.12,
  coins: 0,
  earned: 0,
  target: TARGET,
  caught: [],
  best: null,
  upgrades: { rod: 0, bait: 0, line: 0 },
  fish: [],
  particles: [],
  lure: null,
  hooked: null,
  curious: null,
  power: 0,
  powerDir: 1,
  charging: false,
  castFrom: null,
  castTo: null,
  castT: 0,
  waitT: 0,
  biteAt: 0,
  biteWindow: 0,
  tension: 0,
  bend: 0,
  castSwing: 0,
  crank: 0,
  reelHeld: false,
  slackT: 0,
  cardT: 0,
  lastCatch: null,
  message: '',
  messageT: 0,
  hint: '',
};

const mouse = { x: 0, y: 0 };
let buttons = [];
let hudButtons = [];

function announce(text) { statusEl.textContent = text; }
function say(text, seconds = 2.6) { state.message = text; state.messageT = seconds; announce(text); }

function spawnFish(n) {
  for (let i = 0; i < n; i++) {
    const depth01 = rng();
    const species = pickSpecies(rng, depth01, state.upgrades.bait);
    const mid = (species.depth[0] + species.depth[1]) / 2;
    const y = WATER_Y + 34 + mid * (H - WATER_Y - 92) + (rng() - 0.5) * 36;
    const x = 380 + rng() * 820;
    state.fish.push(new Fish(species, x, y, rng() > 0.5 ? 1 : -1, rng));
  }
}

function resetDay() {
  state.mode = 'aim';
  state.overlay = null;
  state.paused = false;
  state.dayLeft = DAY_SECONDS;
  state.coins = 0;
  state.earned = 0;
  state.caught = [];
  state.best = null;
  state.upgrades = { rod: 0, bait: 0, line: 0 };
  state.fish = [];
  state.particles = [];
  state.lure = null;
  state.hooked = null;
  state.curious = null;
  state.tension = 0;
  state.bend = 0;
  spawnFish(11);
  say('Hold SPACE or mouse to charge your cast!', 3.4);
}

function splash(x, y, n = 16, color = '#dff2ff') {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y,
      vx: (rng() - 0.5) * 190,
      vy: -60 - rng() * 170,
      size: 1.6 + rng() * 2.8,
      life: 0.55 + rng() * 0.4,
      maxLife: 0.9,
      color,
      gravity: 520,
    });
  }
  state.particles.push({ x, y: WATER_Y + 3, vx: 0, vy: 0, size: 12, life: 0.8, maxLife: 0.8, color: 'rgba(255,255,255,0.8)', ring: true, grow: 90 });
}

function sparkle(x, y, text, color = '#ffd76a') {
  state.particles.push({ x, y, vx: 0, vy: -46, size: 21, life: 1.3, maxLife: 1.3, color, text });
  for (let i = 0; i < 12; i++) {
    state.particles.push({
      x: x + (rng() - 0.5) * 70, y: y + (rng() - 0.5) * 30,
      vx: (rng() - 0.5) * 60, vy: -30 - rng() * 60,
      size: 2 + rng() * 2.4, life: 0.8, maxLife: 0.8, color: '#ffe9a3', gravity: -40,
    });
  }
}

function startCharge() {
  if (state.mode !== 'aim' || state.overlay) return;
  state.charging = true;
  state.power = 0;
  state.powerDir = 1;
}

function releaseCast() {
  if (!state.charging || state.mode !== 'aim') return;
  state.charging = false;
  const rodBonus = state.upgrades.rod * 55;
  const dist = 190 + state.power * (560 + rodBonus);
  const targetX = clamp(360 + dist, 400, 1210);
  const depth01 = clamp((targetX - 420) / 760, 0.05, 1);
  const targetY = WATER_Y + 30 + depth01 * (H - WATER_Y - 96);
  state.castFrom = { x: 372, y: WATER_Y - 168 };
  state.castTo = { x: targetX, y: targetY, surfaceX: targetX };
  state.lure = { x: state.castFrom.x, y: state.castFrom.y };
  state.castT = 0;
  state.mode = 'cast';
  state.castSwing = -0.55;
  audio.cast();
  announce(`Cast away, power ${Math.round(state.power * 100)} percent.`);
}

function landCast() {
  state.mode = 'wait';
  state.lure = { x: state.castTo.x, y: state.castTo.y };
  state.waitT = 0;
  const bait = state.upgrades.bait;
  state.biteAt = Math.max(1.6, 4.6 - bait * 0.8) + rng() * 3.6;
  splash(state.lure.x, WATER_Y, 18);
  audio.splash();
  // nearest suitable fish gets curious
  const depth01 = clamp((state.lure.y - WATER_Y) / (H - WATER_Y), 0, 1);
  let bestFish = null, bestScore = Infinity;
  for (const f of state.fish) {
    if (f.state !== 'swim') continue;
    const score = Math.abs(f.x - state.lure.x) + Math.abs(f.y - state.lure.y) * 1.6;
    if (score < bestScore) { bestScore = score; bestFish = f; }
  }
  if (bestFish && rng() > 0.18) {
    // sometimes the curious one is a fresh rarity drawn by the lure depth
    if (rng() < 0.34 + bait * 0.1) {
      const species = pickSpecies(rng, depth01, bait);
      const nf = new Fish(species, clamp(state.lure.x + (rng() > 0.5 ? 260 : -260), 360, 1220), state.lure.y + (rng() - 0.5) * 30, 1, rng);
      state.fish.push(nf);
      bestFish = nf;
    }
    bestFish.state = 'curious';
    state.curious = bestFish;
  }
  say('The lure sinks… watch the bobber.', 2.2);
}

function startBite() {
  state.mode = 'bite';
  state.biteWindow = 0.95 + state.upgrades.bait * 0.12;
  splash(state.lure.x, WATER_Y, 12);
  audio.bite();
  say('BITE! Press SPACE / click NOW!', 1.1);
}

function hookFish() {
  const fish = state.curious;
  if (!fish) return;
  state.mode = 'reel';
  state.hooked = fish;
  fish.state = 'hooked';
  fish.stamina = fish.maxStamina;
  state.tension = 0.42;
  state.slackT = 0;
  audio.hook();
  splash(fish.x, WATER_Y, 20);
  say(`Hooked a ${fish.species.name}! Hold to reel, ease off in the red!`, 2.8);
}

function loseFish(reason) {
  const fish = state.hooked;
  if (fish) {
    fish.state = 'flee';
    fish.dir = fish.x > 640 ? 1 : -1;
  }
  state.hooked = null;
  state.curious = null;
  state.lure = null;
  state.tension = 0;
  state.bend = 0;
  state.mode = 'aim';
  if (reason === 'snap') { audio.snap(); say('SNAP! The line broke — too much tension!', 3); }
  else { audio.escape(); say('It shook free… keep some tension on the line.', 3); }
  spawnFish(1);
}

function landFish() {
  const fish = state.hooked;
  state.hooked = null;
  state.curious = null;
  state.lure = null;
  state.tension = 0;
  state.bend = 0;
  state.fish = state.fish.filter((f) => f !== fish);
  state.caught.push(fish);
  state.coins += fish.value;
  state.earned += fish.value;
  if (!state.best || fish.value > state.best.value) state.best = fish;
  state.lastCatch = fish;
  state.cardT = 0;
  state.mode = 'card';
  splash(330, WATER_Y, 30);
  sparkle(330, WATER_Y - 90, `+${fish.value} coins`);
  audio.caught(fish.species.value >= 38);
  setTimeout(() => audio.coin(), 260);
  announce(`Caught a ${fish.species.name}, ${fish.kg} kilograms, sold for ${fish.value} coins. Catch number ${state.caught.length}.`);
  spawnFish(1);
}

function pressAction() {
  audio.ensure();
  if (state.paused) { state.paused = false; return; }
  if (state.overlay) return;
  if (state.mode === 'title') { resetDay(); return; }
  if (state.mode === 'dayend') { resetDay(); return; }
  if (state.mode === 'card') { state.mode = 'aim'; return; }
  if (state.mode === 'aim') startCharge();
  else if (state.mode === 'bite') hookFish();
  else if (state.mode === 'reel') state.reelHeld = true;
  else if (state.mode === 'wait') {
    // impatient tug: small chance to spook, mostly a plip
    audio.plip();
    splash(state.lure.x, WATER_Y, 5);
  }
}

function releaseAction() {
  if (state.mode === 'aim' && state.charging) releaseCast();
  state.reelHeld = false;
}

function buyUpgrade(id) {
  const up = UPGRADES.find((u) => u.id === id);
  const level = state.upgrades[id];
  if (!up || level >= 3) return;
  const price = up.prices[level];
  if (state.coins < price) { audio.deny(); say('Not enough coins yet — catch more fish!', 2.2); return; }
  state.coins -= price;
  state.upgrades[id]++;
  audio.buy();
  say(`${up.name.split('→')[1].trim()} level ${state.upgrades[id]} equipped!`, 2.6);
}

function handleButton(action) {
  audio.ensure();
  if (action === 'start' || action === 'restart') resetDay();
  else if (action === 'dismiss') state.mode = 'aim';
  else if (action === 'close') state.overlay = null;
  else if (action === 'log') state.overlay = state.overlay === 'log' ? null : 'log';
  else if (action === 'shop') state.overlay = state.overlay === 'shop' ? null : 'shop';
  else if (action === 'help') state.overlay = state.overlay === 'help' ? null : 'help';
  else if (action === 'mute') say(audio.toggleMute() ? 'Sound off' : 'Sound on', 1.4);
  else if (action === 'pause') state.paused = !state.paused;
  else if (action.startsWith('buy:')) buyUpgrade(action.slice(4));
}

function update(dt) {
  state.t += dt;
  if (state.messageT > 0) state.messageT -= dt;
  state.castSwing = lerp(state.castSwing, 0, dt * 5);

  // particles always drift
  for (const p of state.particles) {
    p.life -= dt;
    p.x += (p.vx || 0) * dt;
    p.y += (p.vy || 0) * dt;
    if (p.gravity) p.vy += p.gravity * dt;
    if (p.grow) p.size += p.grow * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  const bounds = { left: 330, right: 1250, top: WATER_Y + 26, bottom: H - 52 };
  for (const f of state.fish) {
    if (f !== state.hooked) f.update(dt, state.t, bounds, state.mode === 'wait' || state.mode === 'bite' ? state.lure : null);
  }
  state.fish = state.fish.filter((f) => !(f.state === 'flee' && (f.x < 320 || f.x > 1270)));

  if (state.paused || state.overlay || state.mode === 'title' || state.mode === 'dayend') return;

  // the day ticks while fishing
  if (state.mode !== 'card') {
    state.dayLeft -= dt;
    state.day01 = clamp(1 - state.dayLeft / DAY_SECONDS, 0, 1);
    if (state.dayLeft <= 0) {
      state.dayLeft = 0;
      state.mode = 'dayend';
      state.lure = null;
      state.hooked = null;
      audio.dayEnd();
      announce(`Sunset. Day's worth ${state.earned} coins from ${state.caught.length} fish.`);
      return;
    }
  }

  if (state.mode === 'aim' && state.charging) {
    state.power += state.powerDir * dt * 1.15;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
    state.castSwing = -state.power * 0.34;
  }

  if (state.mode === 'cast') {
    state.castT += dt / 0.85;
    const k = clamp(state.castT, 0, 1);
    state.lure.x = lerp(state.castFrom.x, state.castTo.x, k);
    const arc = Math.sin(k * Math.PI) * 150;
    state.lure.y = lerp(state.castFrom.y, WATER_Y, k) - arc + (k > 0.92 ? (k - 0.92) * 300 : 0);
    if (state.castT >= 1) landCast();
  }

  if (state.mode === 'wait') {
    state.waitT += dt;
    state.lure.y += Math.sin(state.t * 1.7) * 5 * dt;
    if (state.curious) {
      const d = Math.hypot(state.curious.x - state.lure.x, state.curious.y - state.lure.y);
      if (d < 26 && state.waitT > 0.8) startBite();
      else if (state.waitT > state.biteAt + 5) startBite();
    } else if (state.waitT > state.biteAt) {
      // nothing came: reel in empty
      state.lure = null;
      state.mode = 'aim';
      say('No bites there… cast somewhere else.', 2.4);
      audio.plip();
    }
  }

  if (state.mode === 'bite') {
    state.biteWindow -= dt;
    if (state.curious) {
      state.curious.x = state.lure.x + Math.sin(state.t * 14) * 6;
      state.curious.y = state.lure.y + 8;
    }
    if (state.biteWindow <= 0) {
      if (state.curious) { state.curious.state = 'flee'; state.curious.dir = 1; }
      state.curious = null;
      state.lure = null;
      state.mode = 'aim';
      say('Too slow — it spat the lure out!', 2.6);
      audio.escape();
      spawnFish(1);
    }
  }

  if (state.mode === 'reel' && state.hooked) {
    const fish = state.hooked;
    fish.phase += dt * 9;
    fish.surgeT -= dt;
    if (fish.surgeT <= -1.2 - rng() * 1.6) fish.surgeT = 0.7 + rng() * 0.7;
    const surging = fish.surgeT > 0;
    fish.struggle = lerp(fish.struggle, surging ? 1 : 0.25, dt * 4);

    const rodHelp = 1 - state.upgrades.rod * 0.13;
    if (state.reelHeld) {
      state.tension += dt * (0.25 + fish.struggle * 0.33) * rodHelp;
      state.crank += dt * 14;
      if (Math.random() < dt * 9) audio.reelClick();
      // pull the fish toward the jetty, drain stamina in the green
      const green = state.tension > 0.28 && state.tension < 0.82;
      fish.x -= dt * (green ? 76 : 34);
      fish.stamina -= dt * (green ? 17 : 7);
    } else {
      state.tension -= dt * 0.72;
      fish.x += dt * fish.struggle * 26;
      fish.stamina += dt * 2.2;
    }
    if (surging && state.reelHeld && state.tension > 0.8 && Math.random() < dt * 3) audio.strain();
    fish.stamina = clamp(fish.stamina, 0, fish.maxStamina);
    state.tension = clamp(state.tension, 0, 1.05);
    state.bend = clamp(state.tension * 0.9 + fish.struggle * 0.18, 0, 1);

    // fish thrashes at its depth, rising as it tires
    const tired = 1 - fish.stamina / fish.maxStamina;
    const targetY = lerp(fish.y, WATER_Y + 44, dt * (0.25 + tired));
    fish.y = targetY + Math.sin(state.t * 7) * 7 * fish.struggle;
    fish.dir = -1;
    fish.tilt = Math.sin(state.t * 6) * 0.22 * fish.struggle - 0.12;
    if (Math.random() < dt * 2.2) splash(fish.x, WATER_Y, 7);

    const maxTension = 0.86 + state.upgrades.line * 0.045;
    if (state.tension >= maxTension + 0.12) { loseFish('snap'); return; }
    if (state.tension < 0.1) {
      state.slackT += dt;
      if (state.slackT > 1.5) { loseFish('slack'); return; }
    } else state.slackT = 0;

    if (fish.x <= 356 || fish.stamina <= 0) landFish();
  } else {
    state.bend = lerp(state.bend, state.mode === 'wait' || state.mode === 'bite' ? 0.16 : 0, dt * 4);
  }

  if (state.mode === 'card') state.cardT += dt;
}

function draw() {
  const pal = drawSky(ctx, state.t, state.day01);
  drawSea(ctx, state.t, state.day01, pal);

  // fish under the surface (hooked one last, on top)
  for (const f of state.fish) if (f !== state.hooked) drawFishShape(ctx, f, state.t);
  if (state.hooked) drawFishShape(ctx, state.hooked, state.t);

  drawJetty(ctx, state.t);
  const rod = drawFisher(ctx, state.t, state);

  if (state.mode === 'reel' && state.hooked) {
    const f = state.hooked;
    drawLineAndBobber(ctx, rod, { x: f.x + f.length * 0.42 * f.dir, y: f.y }, state, state.t);
  } else if (state.lure && ['cast', 'wait', 'bite'].includes(state.mode)) {
    drawLineAndBobber(ctx, rod, state.lure, state, state.t);
  } else if (state.mode === 'aim' || state.mode === 'title') {
    // idle lure dangling from the rod tip
    const dangle = { x: rod.tipX + Math.sin(state.t * 1.6) * 7, y: rod.tipY + 62 };
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    ctx.lineTo(dangle.x, dangle.y);
    ctx.stroke();
    ctx.fillStyle = '#d94f3f';
    ctx.beginPath(); ctx.arc(dangle.x, dangle.y, 6, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f4f7fa';
    ctx.beginPath(); ctx.arc(dangle.x, dangle.y, 6, 0, Math.PI); ctx.fill();
  }

  drawParticles(ctx, state.particles);

  hudButtons = [
    { x: 1032, y: 12, w: 74, h: 38, label: 'Log (L)', font: 14, action: 'log' },
    { x: 1112, y: 12, w: 80, h: 38, label: 'Shop (B)', font: 14, action: 'shop' },
    { x: 1198, y: 12, w: 68, h: 38, label: audio.muted ? '♪ off' : '♪ on', font: 14, action: 'mute' },
  ];
  drawHud(ctx, state, mouse, hudButtons);

  if (state.mode === 'aim' && state.charging) drawPowerMeter(ctx, state.power);
  if (state.mode === 'reel') drawTension(ctx, state.tension, 0.86 + state.upgrades.line * 0.045, state.hooked);

  buttons = [...hudButtons];
  if (state.mode === 'title') buttons.push(...drawTitle(ctx, state, mouse));
  else if (state.mode === 'card') buttons.push(...drawCatchCard(ctx, state, mouse, state.t));
  else if (state.mode === 'dayend') buttons.push(...drawDayEnd(ctx, state, mouse));
  if (state.overlay === 'log') buttons.push(...drawLog(ctx, state, mouse));
  else if (state.overlay === 'shop') buttons.push(...drawShop(ctx, state, mouse));
  else if (state.overlay === 'help') buttons.push(...drawHelp(ctx, state, mouse));

  if (state.paused) drawHint(ctx, 'Paused — press P or click to resume');
  else if (state.messageT > 0 && state.message) drawHint(ctx, state.message);
  else if (!state.overlay && state.mode === 'aim') drawHint(ctx, 'Hold SPACE / mouse to charge — release to cast');
  else if (!state.overlay && state.mode === 'wait') drawHint(ctx, 'Wait for the bobber to plunge…');
  else if (!state.overlay && state.mode === 'reel') drawHint(ctx, 'Hold to reel · keep tension in the green · ease off on surges');
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return { x: (e.clientX - rect.left - ox) / scale, y: (e.clientY - rect.top - oy) / scale };
}

canvas.addEventListener('pointermove', (e) => { Object.assign(mouse, toGame(e)); });
canvas.addEventListener('pointerdown', (e) => {
  Object.assign(mouse, toGame(e));
  const hit = [...buttons].reverse().find((b) => !b.disabled && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h);
  if (hit) { handleButton(hit.action); return; }
  pressAction();
});
window.addEventListener('pointerup', () => releaseAction());

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') { e.preventDefault(); pressAction(); }
  else if (k === 'l') handleButton('log');
  else if (k === 'b') handleButton('shop');
  else if (k === 'h') handleButton('help');
  else if (k === 'm') handleButton('mute');
  else if (k === 'p') handleButton('pause');
  else if (k === 'r' && state.mode === 'dayend') resetDay();
  else if (k === 'escape') { state.overlay = null; state.paused = false; }
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') releaseAction();
});

// ---- deterministic screenshot presets (?shot=cover|play|catch|shop) ----
function seedCaught(list) {
  state.caught = list.map(([id, kg, value]) => {
    const species = SPECIES.find((s) => s.id === id);
    return { species, kg, value };
  });
  state.earned = state.caught.reduce((a, c) => a + c.value, 0);
  state.coins = state.earned;
  state.best = state.caught.reduce((a, c) => (!a || c.value > a.value ? c : a), null);
}

function applyShot(kind) {
  state.t = 14.2;
  state.fish = [];
  spawnFish(11);
  if (kind === 'cover') {
    state.mode = 'title';
    state.day01 = 0.3;
    state.dayLeft = 147;
    seedCaught([['mackerel', 0.8, 9], ['seabream', 1.4, 16], ['sardine', 0.3, 5]]);
    // a golden koi cruising near the jetty for the cover
    const koi = new Fish(SPECIES.find((s) => s.id === 'koi'), 820, WATER_Y + 92, -1, rng);
    state.fish.push(koi);
  } else if (kind === 'play') {
    state.mode = 'reel';
    state.day01 = 0.45;
    state.dayLeft = 115;
    seedCaught([['mackerel', 0.8, 9], ['seabream', 1.4, 16], ['puffer', 1.1, 19], ['grouper', 3.2, 31], ['sardine', 0.3, 5]]);
    const fish = new Fish(SPECIES.find((s) => s.id === 'tuna'), 760, WATER_Y + 96, -1, rng);
    fish.state = 'hooked';
    fish.stamina = fish.maxStamina * 0.55;
    fish.struggle = 0.8;
    fish.tilt = -0.18;
    state.fish.push(fish);
    state.hooked = fish;
    state.tension = 0.62;
    state.bend = 0.72;
    state.message = 'Hold to reel · keep tension in the green · ease off on surges';
    state.messageT = 99;
    splash(760, WATER_Y, 16);
  } else if (kind === 'catch') {
    state.mode = 'card';
    state.day01 = 0.58;
    state.dayLeft = 88;
    seedCaught([['mackerel', 0.8, 9], ['seabream', 1.4, 16], ['puffer', 1.1, 19], ['grouper', 3.2, 31], ['koi', 2.4, 72]]);
    const fish = new Fish(SPECIES.find((s) => s.id === 'koi'), 330, WATER_Y + 60, 1, rng);
    fish.kg = 2.4;
    fish.value = 72;
    state.lastCatch = fish;
    state.cardT = 1;
  } else if (kind === 'shop') {
    state.mode = 'wait';
    state.day01 = 0.72;
    state.dayLeft = 59;
    seedCaught([['mackerel', 0.8, 9], ['seabream', 1.4, 16], ['puffer', 1.1, 19], ['grouper', 3.2, 31], ['koi', 2.4, 72], ['tuna', 6.1, 44]]);
    state.coins = 96;
    state.upgrades = { rod: 1, bait: 1, line: 0 };
    state.lure = { x: 1010, y: WATER_Y + 118 };
    const curious = new Fish(SPECIES.find((s) => s.id === 'moonfish'), 1110, WATER_Y + 132, -1, rng);
    curious.state = 'curious';
    state.fish.push(curious);
    state.curious = curious;
    state.overlay = 'shop';
  }
  announce(`Dusk at the Jetty, ${kind} scene.`);
}

if (shot) applyShot(shot);
else spawnFish(11);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else {
    // frozen scene, gentle life for the capture
    state.t += dt * 0.35;
    for (const p of state.particles) { p.life -= dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (p.gravity) p.vy += p.gravity * dt; if (p.grow) p.size += p.grow * dt; }
    state.particles = state.particles.filter((p) => p.life > 0);
  }
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1b2340';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
