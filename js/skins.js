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
    id: 'knight', name: 'BASIC SKIN', price: 0,
    armorTop: '#5b95f5', armorBottom: '#2b5fc0', outline: '#1c3f8f',
    helmet: '#4f8ef7', visor: '#12244d', belt: '#d9a441',
    emblem: '#bfe0ff', arms: '#274b8f', muzzle: '#59c2ff',
    plume: '#ff5a4e', plumeEdge: '#c23a30',
    perk: 'Collect coins, dodge slimes, stay alive.',
  },
  {
    id: 'crimson', name: 'CRIMSON SKIN', price: 50,
    armorTop: '#f0625a', armorBottom: '#b3261e', outline: '#6e1420',
    helmet: '#e84a42', visor: '#330d0d', belt: '#ffd23f',
    emblem: '#ffe3c2', arms: '#5c1010', muzzle: '#ffb35c',
    plume: '#ffd23f', plumeEdge: '#b8860b',
    novaChance: 0.05, perk: '5% chance a bolt blasts EVERY slime.',
  },
  {
    id: 'emerald', name: 'EMERALD SKIN', price: 120,
    armorTop: '#6fe06a', armorBottom: '#2f8f3a', outline: '#1c5c24',
    helmet: '#54cc55', visor: '#0f2b12', belt: '#c9a04a',
    emblem: '#e0ffcf', arms: '#1f5c26', muzzle: '#a8ff8f',
    plume: '#ffef9e', plumeEdge: '#b8a03a',
    healChance: 0.10, perk: '10% chance to regain a heart when hurt.',
  },
  {
    id: 'obsidian', name: 'OBSIDIAN SKIN', price: 250,
    armorTop: '#6b5f9e', armorBottom: '#241a3d', outline: '#120b22',
    helmet: '#3a2f52', visor: '#04020a', belt: '#a86ee8',
    emblem: '#d9c2ff', arms: '#181026', muzzle: '#b48cff',
    plume: '#a86ee8', plumeEdge: '#5a2ea6',
    dodgeChance: 0.30, perk: '30% chance a hit does NO damage at all.',
  },
  {
    // A red knight with a bargain: collect COINS_PER_HEART coins while
    // wearing it, then trade the whole run's coins for one extra heart.
    id: 'vow', name: 'RED SKIN', price: 50,
    armorTop: '#ff5a5a', armorBottom: '#8e0f1a', outline: '#4a060e',
    helmet: '#e02b34', visor: '#260408', belt: '#ffd23f',
    emblem: '#ffd9d0', arms: '#3f0509', muzzle: '#ff8a7a',
    plume: '#ffd9a0', plumeEdge: '#c98f1b',
    maxHearts: 4, perk: '+1 heart for just 50 coins!.',
  },
  {
    id: 'golden', name: 'GOLDEN SKIN', price: 500,
    armorTop: '#ffe27a', armorBottom: '#d99a1a', outline: '#7c4a12',
    helmet: '#ffd23f', visor: '#5a3b00', belt: '#fff3b0',
    emblem: '#fff8d8', arms: '#8a5a00', muzzle: '#fff3c0',
    plume: '#ff5a4e', plumeEdge: '#c23a30',
    doubleJump: true, perk: 'Double jump! Press jump again in mid-air.',
  },
  {
    id: 'pink', name: 'ROSE SKIN', price: 120,
    armorTop: '#ffb6d5', armorBottom: '#e0559a', outline: '#8a2450',
    helmet: '#ff9cc4', visor: '#4a0f2a', belt: '#fff0f6',
    emblem: '#ffffff', arms: '#7a1f45', muzzle: '#ffd6e8',
    plume: '#ffffff', plumeEdge: '#ff9cc4',
    maxHearts: 6,
    perk: '6 hearts instead of 3! Comes with the Petal Wand.',
  },
  // The secret reward: every power at once. Hidden from the shop and
  // only obtainable by finding the crown in the secret chamber.
  {
    id: 'crown', name: 'CROWN OF POWER', price: null, hidden: true,
    armorTop: '#fff6c9', armorBottom: '#e8b52f', outline: '#8a5a00',
    helmet: '#ffe27a', visor: '#5a3b00', belt: '#ffffff',
    emblem: '#ffffff', arms: '#b8860b', muzzle: '#ffffff',
    plume: '#ffffff', plumeEdge: '#c9c9d8',
    doubleJump: true, healChance: 0.30, dodgeChance: 0.40, novaChance: 0.20,
    maxHearts: 7,
    pitProof: true,
    perk: 'ALL POWERS AT ONCE, plus 6 hearts. Found in the secret chamber.',
  },
    {
        id: 'dirty', name: 'DIRTY SKIN', price: 50, hidden: false,
    armorTop: '#7a6a4a', armorBottom: '#3f3424', outline: '#1f1a10',
    helmet: '#756139', visor: '#0f0d08', belt: '#6b6262',
    emblem: '#b8a06a', arms: '#2a2318', muzzle: '#dbca9b',
    plume: '#6b5a34', plumeEdge: '#3a2f1a',
    pitProof: true,
    perk: 'Pits never hurt you. Can be earned by the code: dirty.',
  },
];

function skinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}

// ---------------- weapon skins ----------------
// Every weapon is its own SHAPE as well as its own colours, and they
// live on page 2 of the shop.
//
// Combat stats: big heavy weapons hit hard but fire slowly; small
// weapons fire fast for a little damage.
//   damage    hp removed per bolt (normal slime 2, tank 3, boss 12)
//   cooldown  seconds between shots
//   speed     bolt flight speed (px/s)
//   size      drawn length of the bolt
//   knock     px a slime is shoved along its patrol path
//
// Shapes (see drawWeapon in player.js):
//   staff    tall magic staff, prongs + gem
//   scepter  short chunky bronze mace
//   wisp     little twig with a floating mote - tiny and very quick
//   orb      long rod holding a floating sphere of void
//   blade    magic sword, heavy hitter
//   crown    golden staff crowned with a sun
//   hammer   war hammer, the biggest damage in the game
//   trident  three-pronged spear with a gem core
//   axe      crescent battle axe on a long haft
//   wand     short crescent-tipped wand, quick and cheap
//
// A weapon is unlocked by buying it with coins; the weapons that match
// a knight skin are free once you own that skin.

const WEAPONS = [
  {
    id: 'arcane', name: 'BASIC SCEPTRE', shape: 'staff', forSkin: 'knight', price: 0,
    wood: '#6e4a20', woodEdge: '#3f2a10', metal: '#c9c9d8', metalEdge: '#6b6b80',
    gem: '#3fb0ff', glow: '90, 190, 255', bolt: '#7fd0ff', boltHead: '#ffffff',
    damage: 1, cooldown: 0.28, speed: 720, size: 24, knock: 0,
    perk: 'Starter staff. Balanced in every way.',
  },
  {
    id: 'ember', name: 'EMBER SCEPTRE', shape: 'scepter', forSkin: 'crimson', price: 40,
    wood: '#7a2a1a', woodEdge: '#3d100a', metal: '#ffb35c', metalEdge: '#b57320',
    gem: '#ff6b3c', glow: '255, 130, 60', bolt: '#ffb35c', boltHead: '#fff3c0',
    damage: 2, cooldown: 0.5, speed: 640, size: 34, knock: 30,
    perk: 'Heavy bronze mace. 2 damage, slow shots.',
  },
  {
    id: 'wisp', name: 'WISP SCEPTRE', shape: 'wisp', forSkin: 'emerald', price: 40,
    wood: '#4f7a2a', woodEdge: '#2a4415', metal: '#c9a04a', metalEdge: '#7c6420',
    gem: '#a8ff8f', glow: '150, 240, 120', bolt: '#a8ff8f', boltHead: '#f0ffe0',
    damage: 1, cooldown: 0.15, speed: 860, size: 18, knock: 0,
    perk: 'Tiny twig. Fast little bolts.',
  },
  {
    id: 'void', name: 'VOID SCEPTRE', shape: 'orb', forSkin: 'obsidian', price: 110,
    wood: '#2a2040', woodEdge: '#120b22', metal: '#a86ee8', metalEdge: '#5a2ea6',
    gem: '#c9a0ff', glow: '180, 140, 255', bolt: '#c9a0ff', boltHead: '#f3e6ff',
    damage: 2, cooldown: 0.34, speed: 760, size: 28, knock: 10,
    perk: 'Floating void orb. 2 damage, steady rate.',
  },
  {
    // comes free with the RED VOW skin - a slow, heavy two-damage scepter
    id: 'vowblade', name: 'RED SCEPTRE', shape: 'scepter', forSkin: 'vow', price: 60,
    wood: '#6a0c14', woodEdge: '#2e0307', metal: '#ff6b5e', metalEdge: '#9c1f14',
    gem: '#ff5a5a', glow: '255, 90, 90', bolt: '#ff8a7a', boltHead: '#ffe0d8',
    damage: 2, cooldown: 0.62, speed: 620, size: 32, knock: 35,
    perk: 'Red vow scepter. 2 damage, slow heavy bolts.',
  },
  {
    id: 'blade', name: 'SWORD', shape: 'blade', price: 125,
    wood: '#3c2a1a', woodEdge: '#1e140b', metal: '#dfe8ff', metalEdge: '#8d9abf',
    gem: '#7fe9ff', glow: '120, 210, 255', bolt: '#9fe0ff', boltHead: '#ffffff',
    damage: 3, cooldown: 0.62, speed: 900, size: 40, knock: 40,
    perk: 'Magic sword. 3 damage, slow swing.',
  },
  {
    id: 'sun', name: 'SUN SCEPTRE', shape: 'crown', forSkin: 'golden', price: 180,
    wood: '#8a5a00', woodEdge: '#4a2e00', metal: '#ffe27a', metalEdge: '#b8860b',
    gem: '#fff3b0', glow: '255, 230, 140', bolt: '#ffe27a', boltHead: '#ffffff',
    damage: 2, cooldown: 0.20, speed: 840, size: 26, knock: 10,
    perk: 'Sun-crowned staff. 2 damage, fast.',
  },
  {
    id: 'hammer', name: 'STRONG HAMMER', shape: 'hammer', price: 200,
    wood: '#5a3a1c', woodEdge: '#2a1a0a', metal: '#9aa3b0', metalEdge: '#4a515c',
    gem: '#ffb35c', glow: '255, 170, 90', bolt: '#ffcf8a', boltHead: '#fff6d8',
    damage: 4, cooldown: 0.80, speed: 520, size: 46, knock: 70,
    perk: 'War hammer. 4 damage, very slow.',
  },
  {
    id: 'trident', name: 'BLUE TRIDENT', shape: 'trident', price: 160,
    wood: '#1f4a6e', woodEdge: '#0c2436', metal: '#8fe8ff', metalEdge: '#2f7fa8',
    gem: '#3ff0ff', glow: '100, 230, 255', bolt: '#8ff4ff', boltHead: '#ffffff',
    damage: 2, cooldown: 0.4, speed: 780, size: 30, knock: 20,
    perk: 'Three prongs. 2 damage, middling speed.',
  },
  {
    id: 'axe', name: 'GOOD AXE', shape: 'axe', price: 170,
    wood: '#6a4a24', woodEdge: '#33210f', metal: '#d9d2c4', metalEdge: '#7a705f',
    gem: '#ff7a5c', glow: '255, 140, 100', bolt: '#ffa07a', boltHead: '#fff0e0',
    damage: 3, cooldown: 0.55, speed: 700, size: 36, knock: 50,
    perk: 'Crescent blade. 3 damage, slower swings.',
  },
  {
    id: 'wand', name: 'SPARK WAND', shape: 'wand', price: 80,
    wood: '#4a3f66', woodEdge: '#221c33', metal: '#ffe9a8', metalEdge: '#b8963f',
    gem: '#fff3a0', glow: '255, 240, 150', bolt: '#fff3a0', boltHead: '#ffffff',
    damage: 1, cooldown: 0.12, speed: 900, size: 16, knock: 0,
    perk: 'Little wand. Tiny bolts, super fast.',
  },
  {
    // comes free with the PINK ROSE skin - tiny and very quick
    id: 'petal', name: 'PETAL WAND', shape: 'wand', forSkin: 'pink', price: 120,
    wood: '#ff9cc4', woodEdge: '#a8306a', metal: '#ffe0ee', metalEdge: '#e0559a',
    gem: '#ff9cc4', glow: '255, 150, 200', bolt: '#ffb6d5', boltHead: '#ffffff',
    damage: 1, cooldown: 0.1, speed: 960, size: 15, knock: 0,
    perk: 'Tiny rose wand. Pink bolts, super fast.',
  },
  {
    // the crown's own weapon - never sold, granted with the crown
    id: 'radiant', name: 'RADIANT SCEPTRE', shape: 'crown', forSkin: 'crown',
    price: null, hidden: true,
    wood: '#b8860b', woodEdge: '#5a3b00', metal: '#fff3b0', metalEdge: '#b8860b',
    gem: '#ffffff', glow: '255, 250, 210', bolt: '#fff3c0', boltHead: '#ffffff',
    damage: 2, cooldown: 0.22, speed: 860, size: 28, knock: 20,
    perk: 'The crown\'s own sceptre. Fast and strong.',
  },
  {
    // the dirty's own weapon - sold, granted with dirty
    id: 'sceptre', name: 'CHOCOLATE SCEPTRE', shape: 'dirty', forSkin: 'dirty',
    price: 50,
    wood: '#7c7972', woodEdge: '#5a3b00', metal: '#999372', metalEdge: '#b8860b',
    gem: '#6d6464', glow: '255, 250, 210', bolt: '#4d4a40', boltHead: '#665858',
    damage: 2, cooldown: 0.35, speed: 860, size: 20, knock: 20,
    perk: 'dirty is dirty this is CHOCOLATE!',
  },
];

// The weapon that comes with a knight skin.
function weaponForSkin(skinId) {
  return WEAPONS.find((w) => w.forSkin === skinId) || WEAPONS[0];
}

// How many coins the RED VOW needs before it can be traded for a heart.
const COINS_PER_HEART = 50;

// Redeemable money codes: exact match, one use per profile.
// SlavaTI2006 is the code the shopkeeper handed out.
const MONEY_CODES = {
  SlavaTI2006: 250,
  Vilen255: 9999,
  yanai1742: 200,
  dirty: 50,
};

function weaponById(id) {
  return WEAPONS.find((w) => w.id === id) || WEAPONS[0];
}

// The weapon actually in Sir Nova's hands right now.
function equippedWeapon() {
  if (typeof Profile === 'undefined') return WEAPONS[0];
  const w = weaponById(Profile.weapon);
  if (Profile.ownsWeapon(w.id)) return w;
  return weaponForSkin(Profile.skin);
}

// ---------------- profile (wallet + owned skins, persisted) ----------------

const Profile = {
  KEY: 'knightfall.profile.v1',
  coins: 0,
  owned: ['knight'],
  skin: 'knight',
  weapons: [],      // weapon ids bought outright
  weapon: 'arcane', // the weapon chosen in the shop
  codes: [],        // money codes already redeemed (one use each)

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
        if (Array.isArray(data.weapons)) {
          this.weapons = WEAPONS
            .filter((w) => data.weapons.includes(w.id))
            .map((w) => w.id);
        }
        if (weaponById(data.weapon).id === data.weapon) this.weapon = data.weapon;
        if (Array.isArray(data.codes)) this.codes = data.codes.filter((c) => typeof c === 'string');
      }
    } catch (e) {
      // private mode / broken storage: just play with the defaults
    }
    if (!this.owned.includes(this.skin)) this.skin = SKINS[0].id;
    if (!this.ownsWeapon(this.weapon)) this.weapon = weaponForSkin(this.skin).id;
  },

  save() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify({
        coins: this.coins,
        owned: this.owned,
        skin: this.skin,
        weapons: this.weapons,
        weapon: this.weapon,
        codes: this.codes,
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

  // A weapon is yours if you bought it, or if it is the weapon that
  // comes with a knight skin you already own.
  ownsWeapon(id) {
    const w = weaponById(id);
    if (this.weapons.includes(w.id)) return true;
    if (w.forSkin) return this.owns(w.forSkin);
    return false;
  },

  // returns true when the purchase went through
  buy(id) {
    const sk = skinById(id);
    // hidden skins (the crown) are never sold - they are found
    if (sk.hidden || this.owns(sk.id) || this.coins < sk.price) return false;
    this.coins -= sk.price;
    this.owned.push(sk.id);
    this.skin = sk.id;   // buying also equips it
    // the matching weapon comes with the skin
    const w = weaponForSkin(sk.id);
    if (w && w.forSkin === sk.id) this.weapon = w.id;
    this.save();
    return true;
  },

  // Buy a weapon outright (weapons that come with a skin cannot be bought).
  buyWeapon(id) {
    const w = weaponById(id);
    if (w.hidden || w.forSkin || this.ownsWeapon(w.id)) return false;
    if (this.coins < w.price) return false;
    this.coins -= w.price;
    this.weapons.push(w.id);
    this.weapon = w.id;  // buying also equips it
    this.save();
    return true;
  },

  equipWeapon(id) {
    if (!this.ownsWeapon(id)) return false;
    this.weapon = weaponById(id).id;
    this.save();
    return true;
  },

  // Award a secret skin (no price, never in the shop) and equip it.
  grant(id) {
    const sk = skinById(id);
    if (!this.owns(sk.id)) this.owned.push(sk.id);
    this.skin = sk.id;
    const w = weaponForSkin(sk.id);
    if (w && w.forSkin === sk.id) this.weapon = w.id;
    this.save();
    return true;
  },

  equip(id) {
    if (!this.owns(id)) return false;
    this.skin = id;
    // switching knight also brings its own weapon along, unless a
    // weapon was chosen by hand and is still owned
    if (!this.ownsWeapon(this.weapon)) this.weapon = weaponForSkin(id).id;
    this.save();
    return true;
  },

  equipped() { return skinById(this.skin); },
  weaponNow() { return weaponById(this.weapon); },

  // Money codes: each code can be redeemed once per profile.
  redeemCode(code) {
    const hit = MONEY_CODES[code];
    if (!hit || this.codes.includes(code)) return null;
    this.codes.push(code);
    this.addCoins(hit);
    return hit;
  },

  // Wipe money and unlocked skins/weapons, back to the free Knight Blue.
  reset() {
    this.coins = 0;
    this.owned = [SKINS[0].id];
    this.skin = SKINS[0].id;
    this.weapons = [];
    this.weapon = WEAPONS[0].id;
    this.codes = [];
    this.save();
  },
};
