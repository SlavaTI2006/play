// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - skins.js
// Sir Nova's skins, the wallet of coins collected across levels
// and the little profile that survives page reloads (localStorage).
//
// Coins are two things at once:
//   - per-level progress (the portal only opens when every coin in
//     the level is picked up), and
//   - wallet money: each coin collected is added once to
//     Profile.coins, and that balance is spent in the skin shop.
// ============================================================

const SKINS = [
  {
    id: 'knight', name: 'KNIGHT BLUE', price: 0,
    armorTop: '#5b95f5', armorBottom: '#2b5fc0', outline: '#1c3f8f',
    helmet: '#4f8ef7', visor: '#12244d', belt: '#d9a441',
    emblem: '#bfe0ff', arms: '#274b8f', muzzle: '#59c2ff',
    plume: '#ff5a4e', plumeEdge: '#c23a30',
  },
  {
    id: 'crimson', name: 'CRIMSON GUARD', price: 40,
    armorTop: '#f0625a', armorBottom: '#b3261e', outline: '#6e1420',
    helmet: '#e84a42', visor: '#330d0d', belt: '#ffd23f',
    emblem: '#ffe3c2', arms: '#5c1010', muzzle: '#ffb35c',
    plume: '#ffd23f', plumeEdge: '#b8860b',
  },
  {
    id: 'emerald', name: 'EMERALD RANGER', price: 90,
    armorTop: '#6fe06a', armorBottom: '#2f8f3a', outline: '#1c5c24',
    helmet: '#54cc55', visor: '#0f2b12', belt: '#c9a04a',
    emblem: '#e0ffcf', arms: '#1f5c26', muzzle: '#a8ff8f',
    plume: '#ffef9e', plumeEdge: '#b8a03a',
  },
  {
    id: 'obsidian', name: 'OBSIDIAN KNIGHT', price: 150,
    armorTop: '#6b5f9e', armorBottom: '#241a3d', outline: '#120b22',
    helmet: '#3a2f52', visor: '#04020a', belt: '#a86ee8',
    emblem: '#d9c2ff', arms: '#181026', muzzle: '#b48cff',
    plume: '#a86ee8', plumeEdge: '#5a2ea6',
  },
  {
    id: 'golden', name: 'GOLDEN KING', price: 250,
    armorTop: '#ffe27a', armorBottom: '#d99a1a', outline: '#7c4a12',
    helmet: '#ffd23f', visor: '#5a3b00', belt: '#fff3b0',
    emblem: '#fff8d8', arms: '#8a5a00', muzzle: '#fff3c0',
    plume: '#ff5a4e', plumeEdge: '#c23a30',
  },
];

function skinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}

// ---------------- profile (wallet + owned skins, persisted) ----------------

const Profile = {
  KEY: 'knightfall.profile.v1',
  coins: 0,
  owned: ['knight'],
  skin: 'knight',

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (typeof data.coins === 'number' && data.coins >= 0) this.coins = Math.floor(data.coins);
        if (Array.isArray(data.owned)) {
          // always keep the free skin, ignore ids that no longer exist
          this.owned = SKINS
            .filter((s) => s.price === 0 || data.owned.includes(s.id))
            .map((s) => s.id);
        }
        if (skinById(data.skin).id === data.skin) this.skin = data.skin;
      }
    } catch (e) {
      // private mode / broken storage: just play with the defaults
    }
    if (!this.owned.includes(this.skin)) this.skin = SKINS[0].id;
  },

  save() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify({
        coins: this.coins,
        owned: this.owned,
        skin: this.skin,
      }));
    } catch (e) { /* storage full or blocked - progress stays for this session */ }
  },

  addCoins(n) {
    this.coins += n;
    this.save();
  },

  owns(id) { return this.owned.includes(id); },

  // returns true when the purchase went through
  buy(id) {
    const sk = skinById(id);
    if (this.owns(sk.id) || this.coins < sk.price) return false;
    this.coins -= sk.price;
    this.owned.push(sk.id);
    this.skin = sk.id;   // buying also equips it
    this.save();
    return true;
  },

  equip(id) {
    if (!this.owns(id)) return false;
    this.skin = id;
    this.save();
    return true;
  },

  equipped() { return skinById(this.skin); },

  // Testing/testing reset helper, also handy if you want a fresh start.
  reset() {
    this.coins = 0;
    this.owned = [SKINS[0].id];
    this.skin = SKINS[0].id;
    this.save();
  },
};
