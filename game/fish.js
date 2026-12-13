// Fish species of the jetty: where they swim, what they are worth, how hard
// they fight, and the colours and markings the renderer paints them with.
export const SPECIES = [
  { id: 'sardine', name: 'Silver Sardine', depth: [0.08, 0.3], value: 4, rarity: 30, stamina: 18, speed: 46, size: 0.55, body: '#b8c9d9', belly: '#eef4f8', fin: '#7d97ad', pattern: 'plain', kg: [0.1, 0.4] },
  { id: 'mackerel', name: 'Striped Mackerel', depth: [0.15, 0.42], value: 8, rarity: 24, stamina: 30, speed: 58, size: 0.75, body: '#3e7fa6', belly: '#dcebf2', fin: '#2a5d7d', pattern: 'stripes', kg: [0.3, 1.1] },
  { id: 'seabream', name: 'Rose Seabream', depth: [0.3, 0.58], value: 14, rarity: 17, stamina: 44, speed: 44, size: 0.9, body: '#e08a7d', belly: '#f7d9c8', fin: '#b85c50', pattern: 'scales', kg: [0.6, 2.0] },
  { id: 'puffer', name: 'Puffball Puffer', depth: [0.35, 0.62], value: 18, rarity: 10, stamina: 38, speed: 30, size: 0.8, body: '#e6c65c', belly: '#f7ecc0', fin: '#c19a2e', pattern: 'spots', round: true, kg: [0.5, 1.6] },
  { id: 'grouper', name: 'Coral Grouper', depth: [0.55, 0.85], value: 26, rarity: 9, stamina: 72, speed: 36, size: 1.15, body: '#a85638', belly: '#e8b48c', fin: '#7d3c24', pattern: 'spots', kg: [1.5, 5.0] },
  { id: 'tuna', name: 'Bluefin Runner', depth: [0.25, 0.55], value: 38, rarity: 6, stamina: 95, speed: 86, size: 1.3, body: '#2b4d8f', belly: '#cfdcee', fin: '#1c3566', pattern: 'stripes', kg: [3.0, 9.0] },
  { id: 'koi', name: 'Golden Koi', depth: [0.2, 0.5], value: 65, rarity: 2.6, stamina: 80, speed: 52, size: 1.05, body: '#f2a81d', belly: '#ffe3a3', fin: '#d17f0a', pattern: 'patches', kg: [1.0, 3.5] },
  { id: 'moonfish', name: 'Moonlit Opah', depth: [0.6, 0.92], value: 120, rarity: 1.4, stamina: 130, speed: 62, size: 1.45, body: '#8d7fc2', belly: '#e3dcf7', fin: '#5f4f96', pattern: 'moon', kg: [4.0, 12.0] },
];

export function pickSpecies(rng, depth01, baitLevel) {
  const pool = SPECIES.map((s) => {
    const mid = (s.depth[0] + s.depth[1]) / 2;
    const fit = Math.max(0.06, 1 - Math.abs(depth01 - mid) * 2.4);
    const rareBoost = s.value >= 38 ? 1 + baitLevel * 0.55 : 1;
    return { s, w: s.rarity * fit * rareBoost };
  });
  let total = pool.reduce((a, p) => a + p.w, 0);
  let roll = rng() * total;
  for (const p of pool) {
    roll -= p.w;
    if (roll <= 0) return p.s;
  }
  return pool[0].s;
}

export class Fish {
  constructor(species, x, y, dir, rng) {
    this.species = species;
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.phase = rng() * Math.PI * 2;
    this.speed = species.speed * (0.8 + rng() * 0.45);
    this.wobble = 0.6 + rng() * 0.8;
    this.state = 'swim'; // swim | curious | hooked | caught | flee
    this.stamina = species.stamina;
    this.maxStamina = species.stamina;
    this.kg = +(species.kg[0] + rng() * (species.kg[1] - species.kg[0])).toFixed(1);
    this.value = Math.round(species.value * (0.7 + (this.kg / species.kg[1]) * 0.8));
    this.struggle = 0;
    this.surgeT = 0;
  }

  get length() { return 54 * this.species.size; }

  update(dt, t, bounds, lure) {
    this.phase += dt * (4 + this.speed * 0.05);
    if (this.state === 'swim' || this.state === 'flee') {
      const sp = this.state === 'flee' ? this.speed * 2.6 : this.speed;
      this.x += this.dir * sp * dt;
      this.y += Math.sin(t * this.wobble + this.phase) * 9 * dt;
      if (this.x < bounds.left + 40) this.dir = 1;
      if (this.x > bounds.right - 40) this.dir = -1;
      this.y = Math.max(bounds.top, Math.min(bounds.bottom, this.y));
    } else if (this.state === 'curious' && lure) {
      const dx = lure.x - this.x;
      const dy = lure.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = this.speed * 1.15;
      this.x += (dx / d) * sp * dt;
      this.y += (dy / d) * sp * dt + Math.sin(t * 3 + this.phase) * 4 * dt;
      this.dir = dx >= 0 ? 1 : -1;
    }
  }
}

export const UPGRADES = [
  { id: 'rod', name: 'Bamboo Rod → Carbon Rod', desc: 'Longer casts, steadier tension', prices: [40, 90, 170], icon: 'rod' },
  { id: 'bait', name: 'Shrimp Bait → Glow Lure', desc: 'Faster bites, rarer fish', prices: [35, 80, 150], icon: 'lure' },
  { id: 'line', name: 'Silk Line → Braided Line', desc: 'Line survives harder surges', prices: [30, 70, 140], icon: 'line' },
];
