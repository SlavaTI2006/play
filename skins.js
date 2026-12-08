// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - skins.js
// Sir Nova's skins, their weapon skins, the wallet of coins and
// the little profile that survives page reloads (localStorage).
//
// Coins are two things at once:
//   - per-level progress (the portal only opens when every coin in
//     the level is picked up), and
//   - wallet money: each coin collected is added once to
//     Profile.coins; that balance is spent in the skin shop and
//     is lost a coin at a time when Sir Nova gets hurt.
//
// Every skin also has a perk, and a matching weapon skin for the
// staff that tints the bolts the same colour.
// ============================================================

const SKINS = [
  {
    id: 'knight', name: 'KNIGHT BLUE', price: 0,
    armorTop: '#5b95f5', armorBottom: '#2b5fc0', outline: '#1c3f8f',
    helmet: '#4f8ef7', visor: '#12244d', belt: '#d9a441',
    emblem: '#bfe0ff', arms: '#274b8f', muzzle: '#59c2ff',
    plume: '#ff5a4e', plumeEdge: '#c23a30',a
    perk: 'Collect coins, dodge slimes, stay alive.',
  },
  {
    id: 'crimson', name: 'CRIMSON GUARD', price: 40,
    armorTop: '#f0625a', armorBottom: '#b3261e', outline: '#6e1420',
    helmet: '#e84a42', visor: '#330d0d', belt: '#ffd23f',
    emblem: '#ffe3c2', arms: '#5c1010', muzzle: '#ffb35c',
    plume: '#ffd23f', plumeEdge: '#b8860b',
    novaChance: 0.05, perk: '5% chance a bolt blasts EVERY slime.',
  },
  {
    id: 'emerald', name: 'EMERALD RANGER', price: 90,
    armorTop: '#6fe06a', armorBottom: '#2f8f3a', outline: '#1c5c24',
    helmet: '#54cc55', visor: '#0f2b12', belt: '#c9a04a',
    emblem: '#e0ffcf', arms: '#1f5c26', muzzle: '#a8ff8f',
    plume: '#ffef9e', plumeEdge: '#b8a03a',
    healChance: 0.10, perk: '10% chance to regain a heart when hurt.',
  },
  {
    id: 'obsidian', name: 'OBSIDIAN KNIGHT', price: 150,
    armorTop: '#6b5f9e', armorBottom: '#241a3d', outline: '#120b22',
    helmet: '#3a2f52', visor: '#04020a', belt: '#a86ee8',
    emblem: '#d9c2ff', arms: '#181026', muzzle: '#b48cff',
    plume: '#a86ee8', plumeEdge: '#5a2ea6',
    dodgeChance: 0.30, perk: '30% chance a hit does NO damage at all.',
  },
  {
    id: 'golden', name: 'GOLDEN KING', price: 250,
    armorTop: '#ffe27a', armorBottom: '#d99a1a', outline: '#7c4a12',
    helmet: '#ffd23f', visor: '#5a3b00', belt: '#fff3b0',
    emblem: '#fff8d8', arms: '#8a5a00', muzzle: '#fff3c0',
    plume: '#ff5a4e', plumeEdge: '#c23a30',
    doubleJump: true, perk: 'Double jump! Press jump again in mid-air.',
  },
];

function skinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}

// ---------------- weapon skins ----------------
// Each knight skin has a matching staff look + bolt tint. They are
// unlocked together with the skin, so there is nothing extra to buy.

const WEAPONS = [
  {
    id: 'arcane', name: 'ARCANE STAFF', forSkin: 'knight',
    wood: '#6e4a20', woodEdge: '#3f2a10', metal: '#c9c9d8', metalEdge: '#6b6b80',
    gem: '#3fb0ff', glow: '90, 190, 255', bolt: '#7fd0ff', boltHead: '#ffffff',
  },
  {
    id: 'ember', name: 'EMBER SCEPTRE', forSkin: 'crimson',
    wood: '#7a2a1a', woodEdge: '#3d100a', metal: '#ffb35c', metalEdge: '#b57320',
    gem: '#ff6b3c', glow: '255, 130, 60', bolt: '#ffb35c', boltHead: '#fff3c0',
  },
  {
    id: 'thorn', name: 'THORN BRANCH', forSkin: 'emerald',
    wood: '#4f7a2a', woodEdge: '#2a4415', metal: '#c9a04a', metalEdge: '#7c6420',
    gem: '#a8ff8f', glow: '150, 240, 120', bolt: '#a8ff8f', boltHead: '#f0ffe0',
  },
  {
    id: 'void', name: 'VOID ROD', forSkin: 'obsidian',
    wood: '#2a2040', woodEdge: '#120b22', metal: '#a86ee8', metalEdge: '#5a2ea6',
    gem: '#c9a0ff', glow: '180, 140, 255', bolt: '#c9a0ff', boltHead: '#f3e6ff',
  },
  {
    id: 'sun', name: 'SUN SCEPTRE', forSkin: 'golden',
    wood: '#8a5a00', woodEdge: '#4a2e00', metal: '#ffe27a', metalEdge: '#b8860b',
    gem: '#fff3b0', glow: '255, 230, 140', bolt: '#ffe27a', boltHead: '#ffffff',
  },
];

function weaponForSkin(skinId) {
  return WEAPONS.find((w) => w.forSkin === skinId) || WEAPONS[0];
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
    // never go below zero
    this.coins = Math.max(0, this.coins + n);
    this.save();
  },

  // Spending / losing money both clamp at 0.
  loseCoins(n) {
    this.addCoins(-Math.abs(n));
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

  // Wipe money and unlocked skins, back to the free Knight Blue.
  reset() {
    this.coins = 0;
    this.owned = [SKINS[0].id];
    this.skin = SKINS[0].id;
    this.save();
  },
};
