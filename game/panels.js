// Overlay panels: title, catch card, catch log, tackle shop, day summary.
import { W, H, panel, button, roundRect, drawFishShape, clamp } from './render.js';
import { UPGRADES } from './fish.js';

export function drawTitle(ctx, state, mouse) {
  panel(ctx, 598, 84, 626, 300);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 52px Georgia, serif';
  ctx.fillText('Dusk at the Jetty', 632, 150);
  ctx.fillStyle = '#fff4dc';
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.fillText('One golden evening. One rod. How much is the day worth?', 634, 180);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#d7e2f2';
  const lines = [
    'Hold SPACE / mouse to charge, release to cast.',
    'When the bobber plunges and “!” pops — press fast to hook!',
    'Hold to reel, ease off when the line screams red.',
    'Sell your catch, upgrade your tackle, beat the sunset.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 634, 218 + i * 26));
  const btn = { x: 634, y: 314, w: 240, h: 48, label: '▶  Start fishing', font: 19, action: 'start' };
  button(ctx, btn, mouse);
  ctx.fillStyle = '#9fb2cc';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Keys: SPACE cast/hook/reel · L log · B shop · H help · M mute · P pause', 634, 380);
  return [btn];
}

export function drawCatchCard(ctx, state, mouse, t) {
  const fish = state.lastCatch;
  if (!fish) return [];
  const pop = clamp(state.cardT / 0.25, 0, 1);
  const w = 560, h = 362;
  const x = W / 2 - w / 2, y = 60 + (1 - pop) * 26;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText(fish.species.value >= 38 ? '★ A RARE CATCH! ★' : 'Caught!', W / 2, y + 44);
  // big fish portrait
  const portrait = { species: fish.species, x: W / 2, y: y + 108, dir: 1, phase: t * 6, length: 54 * fish.species.size, tilt: Math.sin(t * 3) * 0.06 };
  drawFishShape(ctx, portrait, t, 170 / (54 * fish.species.size));
  ctx.fillStyle = '#fff4dc';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(fish.species.name, W / 2, y + 168);
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = '#d7e2f2';
  ctx.fillText(`${fish.kg.toFixed(1)} kg   ·   sold for ${fish.value} coins   ·   catch #${state.caught.length} today`, W / 2, y + 196);
  ctx.strokeStyle = 'rgba(255,205,130,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 36, y + 212); ctx.lineTo(x + w - 36, y + 212); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`CATCH LOG — day's worth ${state.earned} coins`, x + 40, y + 234);
  logRows(ctx, state, x + 52, y + 258, 2);
  const btn = { x: W / 2 - 110, y: y + h - 48, w: 220, h: 38, label: 'Cast again  (SPACE)', font: 16, action: 'dismiss' };
  button(ctx, btn, mouse);
  return [btn];
}

export function logRows(ctx, state, x, y, maxRows) {
  ctx.textAlign = 'left';
  ctx.font = '700 14px system-ui, sans-serif';
  const rows = state.caught.slice(-maxRows).reverse();
  if (!rows.length) {
    ctx.fillStyle = '#9fb2cc';
    ctx.fillText('Nothing yet — the fish are waiting…', x, y + 6);
    return;
  }
  rows.forEach((c, i) => {
    const ry = y + i * 24;
    ctx.fillStyle = c.species.body;
    ctx.beginPath();
    ctx.ellipse(x + 12, ry - 4, 12, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 1, ry - 4); ctx.lineTo(x - 8, ry - 10); ctx.lineTo(x - 8, ry + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff4dc';
    ctx.fillText(c.species.name, x + 34, ry);
    ctx.fillStyle = '#c9d4e8';
    ctx.textAlign = 'right';
    ctx.fillText(`${c.kg.toFixed(1)} kg`, x + 300, ry);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`+${c.value}`, x + 356, ry);
    ctx.textAlign = 'left';
  });
}

export function drawLog(ctx, state, mouse) {
  const x = 720, y = 84, w = 500, h = 356;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 28px Georgia, serif';
  ctx.fillText('Catch Log', x + 28, y + 44);
  ctx.fillStyle = '#fff4dc';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${state.caught.length} fish · ${state.earned} coins`, x + w - 28, y + 44);
  ctx.strokeStyle = 'rgba(255,205,130,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 28, y + 60); ctx.lineTo(x + w - 28, y + 60); ctx.stroke();
  logRows(ctx, state, x + 40, y + 92, 9);
  ctx.fillStyle = '#9fb2cc';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('Rare deep fish pay best — cast far, let the lure sink.', x + 28, y + h - 52);
  const btn = { x: x + w - 150, y: y + h - 44, w: 122, h: 34, label: 'Close (L)', font: 15, action: 'close' };
  button(ctx, btn, mouse);
  return [btn];
}

export function drawShop(ctx, state, mouse) {
  const x = 330, y = 70, w = 620, h = 356;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText('Tackle Shop', x + 30, y + 46);
  ctx.fillStyle = '#fff4dc';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`You have ${state.coins} coins`, x + w - 30, y + 46);
  ctx.textAlign = 'left';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#c9d4e8';
  ctx.fillText(`Today so far: ${state.caught.length} fish caught, ${state.earned} coins earned.`, x + 30, y + 72);
  const buttons = [];
  UPGRADES.forEach((up, i) => {
    const ry = y + 92 + i * 74;
    const level = state.upgrades[up.id];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x + 24, ry, w - 48, 64, 12);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff4dc';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(up.name, x + 44, ry + 26);
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = '#c9d4e8';
    ctx.fillText(up.desc, x + 44, ry + 48);
    // level pips
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#ffd23f' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(x + 330 + p * 22, ry + 32, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (level >= 3) {
      ctx.fillStyle = '#57c785';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MAXED', x + w - 92, ry + 38);
      ctx.textAlign = 'left';
    } else {
      const price = up.prices[level];
      const btn = {
        x: x + w - 168, y: ry + 14, w: 128, h: 38,
        label: `Buy · ${price}`, font: 16, action: `buy:${up.id}`,
        disabled: state.coins < price,
      };
      button(ctx, btn, mouse);
      buttons.push(btn);
    }
  });
  const close = { x: x + w - 150, y: y + h - 46, w: 122, h: 36, label: 'Close (B)', font: 15, action: 'close' };
  button(ctx, close, mouse);
  buttons.push(close);
  return buttons;
}

export function drawDayEnd(ctx, state, mouse) {
  const x = 300, y = 56, w = 680, h = 372;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 36px Georgia, serif';
  ctx.fillText('The sun has set on the jetty', W / 2, y + 52);
  const rating = state.earned >= state.target ? '★ Master of the Jetty ★'
    : state.earned >= state.target * 0.65 ? 'A fine evening’s fishing'
    : state.earned >= state.target * 0.35 ? 'A quiet day on the water'
    : 'The fish win today…';
  ctx.fillStyle = '#fff4dc';
  ctx.font = 'italic 700 20px Georgia, serif';
  ctx.fillText(rating, W / 2, y + 84);
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`Day's worth: ${state.earned} coins  ·  ${state.caught.length} fish  ·  best: ${state.best ? `${state.best.species.name} (${state.best.value})` : '—'}`, W / 2, y + 116);
  logRows(ctx, state, x + 130, y + 152, 6);
  const btn = { x: W / 2 - 130, y: y + h - 58, w: 260, h: 44, label: 'Fish another day  (R)', font: 17, action: 'restart' };
  button(ctx, btn, mouse);
  return [btn];
}

export function drawHelp(ctx, state, mouse) {
  const x = 360, y = 84, w = 560, h = 318;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 28px Georgia, serif';
  ctx.fillText('How to fish', x + 30, y + 46);
  ctx.fillStyle = '#e6eef9';
  ctx.font = '600 16px system-ui, sans-serif';
  const lines = [
    '1. Hold SPACE or mouse — the power meter fills.',
    '2. Release to cast. Far casts reach deep, rich water.',
    '3. Wait for the bobber to plunge and “!” to pop,',
    '    then press SPACE fast to set the hook.',
    '4. Hold to reel. Keep tension in the GREEN:',
    '    red snaps the line, slack lets the fish shake free.',
    '5. Big fish surge — ease off, let them tire, reel again.',
    'Sell every catch, buy better tackle (B), check the log (L).',
    'Earn 300 coins before sunset to master the jetty.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, x + 32, y + 84 + i * 25));
  const btn = { x: x + w - 150, y: y + h - 46, w: 122, h: 36, label: 'Close (H)', font: 15, action: 'close' };
  button(ctx, btn, mouse);
  return [btn];
}
