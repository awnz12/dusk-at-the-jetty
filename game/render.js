// All painting for Dusk at the Jetty: dusk sky, jetty, fisher, cutaway sea,
// fish, HUD, panels (title, catch card, log, shop, day summary).
export const W = 1280;
export const H = 480;
export const WATER_Y = 218;
export const JETTY_X = 268;

export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}

export function skyPalette(day01) {
  // day01: 0 = golden afternoon, 1 = deep dusk
  return {
    top: mixColor('#3a6ea8', '#1d2447', day01),
    mid: mixColor('#e8906a', '#7a4a72', day01),
    low: mixColor('#f7c873', '#e07a5f', day01),
    seaTop: mixColor('#2e7d9b', '#1d4e6e', day01),
    seaDeep: mixColor('#14425e', '#0b2438', day01),
    sun: mixColor('#fff3c4', '#ffb37a', day01),
  };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSky(ctx, t, day01) {
  const pal = skyPalette(day01);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.55, pal.mid);
  g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y);

  // stars fade in late
  if (day01 > 0.45) {
    ctx.fillStyle = `rgba(255,255,255,${(day01 - 0.45) * 1.4})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 173.3) % W;
      const y = (i * 61.7) % 130;
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // sun descending toward the horizon
  const sunX = 880;
  const sunY = lerp(58, WATER_Y - 16, day01);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,220,150,0.85)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();

  // distant headlands
  ctx.fillStyle = mixColor('#5d5a8c', '#2c2c52', day01);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 168);
  ctx.quadraticCurveTo(180, 118, 380, 172);
  ctx.quadraticCurveTo(520, 206, 660, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mixColor('#4a4878', '#232344', day01);
  ctx.beginPath();
  ctx.moveTo(W, WATER_Y);
  ctx.lineTo(W, 150);
  ctx.quadraticCurveTo(1120, 108, 990, 176);
  ctx.quadraticCurveTo(920, 208, 860, WATER_Y);
  ctx.closePath();
  ctx.fill();

  // clouds drifting
  ctx.fillStyle = 'rgba(255,214,190,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % (W + 260)) - 130;
    const cy = 34 + (i % 3) * 34;
    const s = 0.7 + (i % 3) * 0.28;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38 * s, cy + 5, 44 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 42 * s, cy + 6, 40 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // birds
  ctx.strokeStyle = 'rgba(40,36,70,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 311 + t * 22) % (W + 120)) - 60;
    const by = 52 + (i % 3) * 26 + Math.sin(t * 1.4 + i * 2) * 5;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
  return pal;
}

export function drawSea(ctx, t, day01, pal) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.seaTop);
  g.addColorStop(1, pal.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // sun glitter path
  ctx.fillStyle = 'rgba(255,205,130,0.35)';
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 6 + i * 9;
    const spread = 26 + i * 7;
    const x = 880 + Math.sin(t * 1.6 + i * 2.3) * spread * 0.55;
    const w = 14 + ((i * 37) % 30);
    ctx.globalAlpha = 0.5 - i * 0.014;
    roundRect(ctx, x - w / 2, y, w, 3, 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // light rays underwater
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffe9bb';
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 190 + Math.sin(t * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 46, WATER_Y);
    ctx.lineTo(x + 130, H);
    ctx.lineTo(x + 30, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // seabed, rocks, coral, seaweed
  ctx.fillStyle = mixColor('#c9a876', '#6e5a44', day01);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H - 26);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, H - 26 - Math.sin(x * 0.012) * 9);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 145;
    ctx.fillStyle = i % 2 ? '#7d7468' : '#8d8272';
    ctx.beginPath();
    ctx.ellipse(x, H - 24, 30 + (i % 3) * 9, 13, 0, Math.PI, 0);
    ctx.fill();
  }
  for (let i = 0; i < 12; i++) {
    const x = 60 + i * 108;
    const sway = Math.sin(t * 1.3 + i * 1.4) * 7;
    ctx.strokeStyle = i % 3 === 0 ? '#e07a8a' : '#2e8b6e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, H - 28);
    ctx.quadraticCurveTo(x + sway, H - 58, x + sway * 1.7, H - 84 - (i % 3) * 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 12, H - 28);
    ctx.quadraticCurveTo(x + 12 - sway, H - 50, x + 12 - sway * 1.5, H - 68);
    ctx.stroke();
  }

  // surface wave line
  ctx.strokeStyle = 'rgba(255,240,210,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = WATER_Y + Math.sin(x * 0.03 + t * 2.2) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export function drawJetty(ctx, t) {
  // posts into the water
  ctx.fillStyle = '#5a4030';
  for (const x of [36, 128, 220]) ctx.fillRect(x, WATER_Y - 6, 14, 120);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const x of [36, 128, 220]) ctx.fillRect(x, WATER_Y + 26, 14, 88);
  // deck planks
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#8a6544' : '#966f4b';
    ctx.fillRect(i * 42, WATER_Y - 22, 40, 15);
  }
  ctx.fillStyle = '#6e4f34';
  ctx.fillRect(0, WATER_Y - 8, JETTY_X + 26, 5);
  // lantern post with warm light
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(52, WATER_Y - 118, 7, 98);
  ctx.fillRect(52, WATER_Y - 118, 34, 6);
  const flick = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05;
  const glow = ctx.createRadialGradient(84, WATER_Y - 96, 4, 84, WATER_Y - 96, 74);
  glow.addColorStop(0, `rgba(255,196,96,${0.55 * flick})`);
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(6, WATER_Y - 174, 156, 156);
  ctx.fillStyle = '#3a2c20';
  roundRect(ctx, 74, WATER_Y - 112, 20, 28, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  roundRect(ctx, 78, WATER_Y - 108, 12, 20, 3);
  ctx.fill();
  // bucket + coiled rope
  ctx.fillStyle = '#b8493f';
  ctx.beginPath();
  ctx.moveTo(96, WATER_Y - 22);
  ctx.lineTo(126, WATER_Y - 22);
  ctx.lineTo(121, WATER_Y - 52);
  ctx.lineTo(101, WATER_Y - 52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(160, WATER_Y - 25, 22, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(160, WATER_Y - 29, 15, 4.5, 0, 0, Math.PI * 2);
  ctx.stroke();
}

export function rodTip(state) {
  const bend = state.bend || 0;
  const baseX = 232, baseY = WATER_Y - 96;
  const ang = -0.62 + bend * 0.5 + (state.castSwing || 0);
  const len = 168;
  return {
    baseX, baseY,
    tipX: baseX + Math.cos(ang) * len - bend * 34,
    tipY: baseY + Math.sin(ang) * len + bend * 46,
    ang,
  };
}

export function drawFisher(ctx, t, state) {
  const x = 218;
  const deckY = WATER_Y - 22;
  const bob = Math.sin(t * 1.8) * 1.6;
  const lean = (state.bend || 0) * 7 - (state.castSwing || 0) * 10;
  ctx.save();
  ctx.translate(x + lean * 0.4, deckY + bob * 0.3);
  // legs + boots
  ctx.strokeStyle = '#33415e';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-9, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(15, -4); ctx.stroke();
  ctx.fillStyle = '#26304a';
  ctx.fillRect(-19, -7, 18, 7);
  ctx.fillRect(8, -7, 19, 7);
  // jacket body leaning with the fight
  ctx.save();
  ctx.rotate(lean * 0.006);
  ctx.fillStyle = '#d9622b';
  roundRect(ctx, -15, -102, 34, 56, 13);
  ctx.fill();
  ctx.fillStyle = '#f2b04a';
  ctx.fillRect(-15, -66, 34, 7);
  // head + straw hat
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(4, -116, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c20';
  ctx.beginPath(); ctx.arc(11, -117, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e6c65c';
  ctx.beginPath(); ctx.ellipse(4, -127, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(3, -133, 15, 9, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#b8493f';
  ctx.fillRect(-12, -130, 31, 5);
  // arms to the rod grip
  ctx.strokeStyle = '#c4551f';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(10, -92); ctx.lineTo(30, -76); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -84); ctx.lineTo(20, -66); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(31, -75, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(20, -65, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();

  // rod with bend
  const rod = rodTip(state);
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rod.baseX - 26, rod.baseY + 30);
  ctx.quadraticCurveTo(
    rod.baseX + Math.cos(rod.ang) * 92,
    rod.baseY + Math.sin(rod.ang) * 92 + (state.bend || 0) * 10,
    rod.tipX, rod.tipY,
  );
  ctx.stroke();
  // reel
  ctx.fillStyle = '#8d97a5';
  ctx.beginPath(); ctx.arc(rod.baseX - 8, rod.baseY + 16, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d6774';
  ctx.beginPath(); ctx.arc(rod.baseX - 8, rod.baseY + 16, 4, 0, Math.PI * 2); ctx.fill();
  const crank = state.crank || 0;
  ctx.strokeStyle = '#5d6774';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rod.baseX - 8, rod.baseY + 16);
  ctx.lineTo(rod.baseX - 8 + Math.cos(crank) * 13, rod.baseY + 16 + Math.sin(crank) * 13);
  ctx.stroke();
  return rod;
}

export function drawFishShape(ctx, fish, t, scale = 1) {
  const s = fish.species;
  const len = fish.length * scale;
  const hgt = len * (s.round ? 0.72 : 0.42);
  const wag = Math.sin(fish.phase) * 0.35;
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(fish.dir, 1);
  ctx.rotate(fish.tilt || 0);
  // tail
  ctx.fillStyle = s.fin;
  ctx.save();
  ctx.translate(-len * 0.42, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-len * 0.34, -hgt * 0.52);
  ctx.quadraticCurveTo(-len * 0.22, 0, -len * 0.34, hgt * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // body
  const g = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  g.addColorStop(0, s.body);
  g.addColorStop(0.62, s.body);
  g.addColorStop(1, s.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, hgt / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // markings clipped to body
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, hgt / 2, 0, 0, Math.PI * 2);
  ctx.clip();
  if (s.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(20,40,70,0.4)';
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(-len * 0.3 + i * len * 0.15, 0);
      ctx.rotate(0.35);
      ctx.fillRect(-3, -hgt / 2, 6, hgt);
      ctx.restore();
    }
  } else if (s.pattern === 'spots') {
    ctx.fillStyle = 'rgba(90,40,20,0.45)';
    for (let i = 0; i < 9; i++) {
      const px = -len * 0.36 + ((i * 37) % 70) / 100 * len * 0.72;
      const py = ((i * 53) % 60) / 100 * hgt - hgt * 0.3;
      ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.pattern === 'patches') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(-len * 0.25 + i * len * 0.17, (i % 2 ? -1 : 1) * hgt * 0.14, len * 0.09, hgt * 0.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'moon') {
    ctx.fillStyle = 'rgba(255,244,200,0.9)';
    ctx.beginPath(); ctx.arc(-len * 0.05, -hgt * 0.05, hgt * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = s.body;
    ctx.beginPath(); ctx.arc(len * 0.03, -hgt * 0.13, hgt * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.38 + ((i * 29) % 75) / 100 * len * 0.76, ((i * 41) % 55) / 100 * hgt - hgt * 0.27, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.6;
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.32 + i * len * 0.12 + (r % 2) * 5, -hgt * 0.22 + r * hgt * 0.22, 6, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  // dorsal + side fin
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.05, -hgt * 0.78, len * 0.22, -hgt * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(len * 0.08, hgt * 0.16);
  ctx.rotate(0.7 + wag * 0.5);
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.14, hgt * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, hgt * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.34, -hgt * 0.12, Math.max(3, len * 0.055), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c2434';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.12, Math.max(1.8, len * 0.03), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(len * 0.46, hgt * 0.06, len * 0.05, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

export function drawLineAndBobber(ctx, rod, lure, state, t) {
  if (!lure) return;
  const sag = state.mode === 'reel' ? 4 : 26;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = state.mode === 'reel' ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(rod.tipX, rod.tipY);
  ctx.quadraticCurveTo((rod.tipX + lure.x) / 2, Math.max(rod.tipY, lure.y) + sag - Math.abs(lure.x - rod.tipX) * 0.04, lure.x, lure.y);
  ctx.stroke();
  if (state.mode === 'cast') {
    ctx.fillStyle = '#e8eef4';
    ctx.beginPath(); ctx.arc(lure.x, lure.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d94f3f';
    ctx.beginPath(); ctx.arc(lure.x, lure.y - 3, 4, Math.PI, 0); ctx.fill();
  } else if (state.mode === 'wait' || state.mode === 'bite') {
    // bobber on the surface, lure below on a short leader
    const bobY = WATER_Y + Math.sin(t * 2.4) * 2.4 + (state.mode === 'bite' ? 7 : 0);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lure.x, bobY);
    ctx.lineTo(lure.x, lure.y);
    ctx.stroke();
    ctx.fillStyle = '#f4f7fa';
    ctx.beginPath(); ctx.arc(lure.x, bobY, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d94f3f';
    ctx.beginPath(); ctx.arc(lure.x, bobY, 8, Math.PI, 0); ctx.fill();
    ctx.fillRect(lure.x - 1.5, bobY - 16, 3, 9);
    // ripples
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 3; i++) {
      const r = 14 + ((t * 26 + i * 17) % 44);
      ctx.globalAlpha = 0.55 - r / 110;
      ctx.beginPath();
      ctx.ellipse(lure.x, WATER_Y + 3, r, r * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // glowing lure
    const glow = ctx.createRadialGradient(lure.x, lure.y, 1, lure.x, lure.y, 22);
    glow.addColorStop(0, 'rgba(255,220,120,0.9)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lure.x - 24, lure.y - 24, 48, 48);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(lure.x, lure.y, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  if (state.mode === 'bite') {
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#7a4a00';
    ctx.lineWidth = 3;
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const bounce = Math.abs(Math.sin(t * 10)) * 8;
    ctx.strokeText('!', lure.x, WATER_Y - 34 - bounce);
    ctx.fillText('!', lure.x, WATER_Y - 34 - bounce);
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    if (p.ring) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.text) {
      ctx.font = `800 ${p.size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,14,34,0.45)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = 'rgba(22,30,54,0.92)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,205,130,0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

export function button(ctx, btn, mouse) {
  const hover = mouse.x >= btn.x && mouse.x <= btn.x + btn.w && mouse.y >= btn.y && mouse.y <= btn.y + btn.h;
  ctx.fillStyle = btn.disabled ? 'rgba(90,100,120,0.55)' : hover ? '#f2a541' : '#e07f2e';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.fillStyle = btn.disabled ? '#c8d0dc' : '#2a1a08';
  ctx.font = `800 ${btn.font || 16}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  return hover;
}

export function drawHud(ctx, state, mouse, buttons) {
  // top bar
  ctx.fillStyle = 'rgba(18,24,46,0.72)';
  roundRect(ctx, 14, 12, 470, 46, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,130,0.4)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 14, 12, 470, 46, 12);
  ctx.stroke();
  // coin
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(40, 35, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('$', 40, 40);
  ctx.fillStyle = '#fff4dc';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.coins}`, 60, 42);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = '#c9d4e8';
  ctx.fillText('coins', 60 + ctx.measureText(`${state.coins}`).width + 22, 42);
  // catch count with mini fish
  ctx.fillStyle = '#7fd4c9';
  ctx.beginPath();
  ctx.ellipse(196, 35, 15, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(182, 35); ctx.lineTo(170, 27); ctx.lineTo(170, 43);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#123';
  ctx.beginPath(); ctx.arc(204, 33, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff4dc';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(`${state.caught.length}`, 218, 42);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = '#c9d4e8';
  ctx.fillText('caught', 218 + ctx.measureText(`${state.caught.length}`).width + 22, 42);
  // day clock arc
  const cx = 386, cy = 40;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 26, Math.PI, 0); ctx.stroke();
  const a = Math.PI + state.day01 * Math.PI;
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff4dc';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const mins = Math.max(0, Math.ceil(state.dayLeft));
  ctx.fillText(`${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`, cx + 52, 42);
  // target progress
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, 498, 20, 300, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, 498, 20, 300 * clamp(state.earned / state.target, 0, 1), 10, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,244,220,0.95)';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day's worth ${state.earned} / ${state.target} coins`, 502, 48);

  for (const b of buttons) button(ctx, b, mouse);
}

export function drawPowerMeter(ctx, power) {
  const x = 330, y = 118, w = 300, h = 20;
  ctx.fillStyle = 'rgba(18,24,46,0.8)';
  roundRect(ctx, x - 10, y - 30, w + 20, 66, 12);
  ctx.fill();
  ctx.fillStyle = '#fff4dc';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAST POWER — release to throw!', x + w / 2, y - 10);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#57c785');
  g.addColorStop(0.65, '#ffd23f');
  g.addColorStop(1, '#e05252');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w * power, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 8);
  ctx.stroke();
}

export function drawTension(ctx, tension, maxTension, fish) {
  const x = 1188, y = 110, w = 34, h = 300;
  ctx.fillStyle = 'rgba(18,24,46,0.8)';
  roundRect(ctx, x - 12, y - 44, w + 24, h + 92, 12);
  ctx.fill();
  ctx.fillStyle = '#fff4dc';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LINE', x + w / 2, y - 26);
  ctx.fillText('TENSION', x + w / 2, y - 10);
  // zones: slack / green / danger
  const dangerAt = maxTension;
  const greenLo = 0.28, greenHi = dangerAt * 0.78;
  ctx.fillStyle = '#3a6ea8';
  ctx.fillRect(x, y + h * (1 - greenLo), w, h * greenLo);
  ctx.fillStyle = '#57c785';
  ctx.fillRect(x, y + h * (1 - greenHi), w, h * (greenHi - greenLo));
  ctx.fillStyle = '#e05252';
  ctx.fillRect(x, y, w, h * (1 - greenHi));
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  const ty = y + h * (1 - clamp(tension, 0, 1));
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(x - 8, ty);
  ctx.lineTo(x + w + 8, ty);
  ctx.lineTo(x + w / 2, ty - 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 4, ty - 2, w + 8, 4);
  // fish stamina
  if (fish) {
    ctx.fillStyle = '#fff4dc';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('FISH', x + w / 2, y + h + 22);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, x - 4, y + h + 28, w + 8, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#7fd4c9';
    roundRect(ctx, x - 4, y + h + 28, (w + 8) * clamp(fish.stamina / fish.maxStamina, 0, 1), 10, 5);
    ctx.fill();
  }
}

export function drawHint(ctx, text) {
  ctx.font = '700 16px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36;
  ctx.fillStyle = 'rgba(18,24,46,0.78)';
  roundRect(ctx, W / 2 - w / 2, H - 44, w, 34, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,130,0.45)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, W / 2 - w / 2, H - 44, w, 34, 17);
  ctx.stroke();
  ctx.fillStyle = '#fff4dc';
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, H - 22);
}
