// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - main.js
// Game states, the main loop, camera, entity collisions,
// particles, the portal between levels, background rendering
// and the HUD.
// ============================================================

const VIEW_W = 1280;
const VIEW_H = 720;
const SHOOT_COOLDOWN = 0.28; // seconds between magic bolts

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const Game = {
  state: 'menu', // 'menu' | 'playing' | 'gameover' | 'victory'
  currentLevel: 0,
  player: null,
  platforms: [],
  enemies: [],
  healSlimes: [],
  boss: null,
  snake: null,
  snakeEaten: false, // set the frame THE BURROWER swallows Sir Nova
  blueCoin: null,
  hazards: [],   // falling walls called down by the boss
  ammo: null,    // null = unlimited bolts; a number = limited (boss level)
  projectiles: [],
  coins: [],
  particles: [],
  floaters: [],  // rising text like "-1 COIN"
  novaFlash: 0,  // screen flash from the crimson nova
  cameraX: 0,
  coinCount: 0,
  runCoins: 0,       // coins picked up in this run (CRIMSON VOW counts these)
  heartBought: false, // true once the CRIMSON VOW traded 50 coins for a heart
  time: 0,
};

// ---------------- small shared canvas helpers ----------------
// (Used by the entity draw functions in the other files too.)

function beginRoundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y;
}

// Broken crumbling/cracked platforms stop colliding until they rebuild.
function platformSolid(p) {
  return !((p.type === 'crumble' || p.type === 'cracked') && p.state === 'broken');
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

// ---------------- screens (HTML overlays) ----------------

const screens = {
  menu: document.getElementById('menu-screen'),
  howto: document.getElementById('howto-screen'),
  shop: document.getElementById('shop-screen'),
  secret: document.getElementById('secret-screen'),
  gameover: document.getElementById('gameover-screen'),
  victory: document.getElementById('victory-screen'),
};

function showScreen(name) {
  for (const key in screens) screens[key].classList.toggle('hidden', key !== name);
}

function hideScreens() {
  for (const key in screens) screens[key].classList.add('hidden');
}

// ---------------- game state changes ----------------

// (Re)build every entity from the current level's data.
function resetLevel() {
  Game.player = new Player(LEVEL.SPAWN);
  Game.player.applySkin(Profile.equipped()); // the skin chosen in the shop
  // runtime copies of the platforms: crumble state, swing positions and
  // collision boxes live on the copy, never on the level template
  Game.platforms = LEVEL.platforms.map((p) => {
    const c = { ...p };
    c.rect = { x: c.x, y: c.y, w: c.w, h: c.h };
    if (p.type === 'moving') {
      c.baseX = c.x; // the glide path starts at the data position
      updateMoving(c, Game.time);
      c.prevX = c.x;
      c.dx = 0;
    } else if (p.type === 'crumble' || p.type === 'cracked') {
      c.state = 'solid';
      c.timer = 0;
      c.touched = false;
      c.halves = [];
    }
    return c;
  });
  Game.enemies = LEVEL.enemies
    .concat(LEVEL.laserSlimes || [])
    .concat(LEVEL.shooterSlimes || [])
    .map((e) => new Enemy(e));
  Game.healSlimes = (LEVEL.healSlimes || []).map((s) => new HealSlime(s));
  Game.snake = LEVEL.snake ? new Snake(LEVEL.snake) : null;
  Game.snakeEaten = false;
  Game.snakeSpits = [];
  Game.boss = LEVEL.boss ? new Boss(LEVEL.boss) : null;
  Game.blueCoin = LEVEL.blueCoin
    ? { x: LEVEL.blueCoin.x, y: LEVEL.blueCoin.y, taken: false, unlocked: false }
    : null;
  Game.hazards = [];
  Game.ammo = LEVEL.limitedAmmo !== undefined ? LEVEL.limitedAmmo : null;
  // the hidden doorway above the blue coin (only in the boss level, and
  // it disappears from the world once the crown has been found)
  Game.secretPortal = LEVEL.secretPortal ? { ...LEVEL.secretPortal } : null;
  Game.secretCooldown = 0;
  Game.coins = LEVEL.coins.map((c) => ({ x: c.x, y: c.y, collected: false }));
  if (Game.heartBought) {
    // the bought heart is part of the run's backpack: carry it forward
    const pl = Game.player;
    pl.health += 1;
    pl.maxHealth += 1;
  }
  Game.projectiles = [];
  Game.particles = [];
  Game.floaters = [];
  Game.novaFlash = 0;
  Game.coinCount = 0;
  Game.cameraX = 0;
}

// Switch to a level and start playing it right away.
// `keepRun` = carry the CRIMSON VOW heart (and its coin tally) into the
// next level; a manual level pick or a retry starts a fresh run instead.
function startLevel(index, keepRun) {
  if (!keepRun) clearRunHeart();
  Game.currentLevel = index;
  LEVEL = LEVELS[index];
  resetLevel();
  Game.state = 'playing';
  hideScreens();
}

// PLAY on the menu = start a fresh run from level 1
function startGame() { startLevel(0); }

// TRY AGAIN / R = replay the level you are currently on
function retryLevel() { startLevel(Game.currentLevel); }

function toMenu() {
  clearRunHeart();
  Game.currentLevel = 0;
  LEVEL = LEVELS[0];
  resetLevel();
  Game.state = 'menu';
  showScreen('menu');
  refreshCoinHud();
}

function gameOver() {
  Game.state = 'gameover';
  SFX.playerDie();
  const p = Game.player;
  spawnBurst(
    clamp(p.centerX, 40, LEVEL.WORLD_WIDTH - 40),
    Math.min(p.centerY, 700),
    '#7fb2ff', 18, 260
  );
  showScreen('gameover');
}

// ---------------- the secret chamber ----------------

// The hidden doorway floats above the blue coin. Touching it (only a
// double jump reaches that high) opens the secret chamber overlay.
function secretPortalUnlocked() {
  return !!Game.secretPortal && !Profile.owns('crown');
}

function enterSecretChamber() {
  Game.state = 'secret';
  Game.secretCooldown = 1.0;
  SFX.unlock();
  const sp = Game.secretPortal;
  spawnBurst(sp.x + sp.w / 2, sp.y + sp.h / 2, '#fff3b0', 26, 260);
  drawCrownPreview();
  showScreen('secret');
}

// The crown overlay: a golden knight portrait drawn on its own canvas.
function drawCrownPreview() {
  const box = document.getElementById('crown-preview');
  if (!box) return;
  const c = box.getContext('2d');
  const W = box.width;
  const H = box.height;
  c.clearRect(0, 0, W, H);
  drawSkinPreview(box, skinById('crown'));

  // a sparkling crown above the knight's helmet
  c.save();
  c.translate(W / 2, H * 0.26);
  c.fillStyle = '#ffd23f';
  c.strokeStyle = '#8a5a00';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-34, 8); c.lineTo(-34, -14); c.lineTo(-17, -2);
  c.lineTo(0, -24); c.lineTo(17, -2); c.lineTo(34, -14); c.lineTo(34, 8);
  c.closePath();
  c.fill(); c.stroke();
  c.fillStyle = '#ff5a4e';
  c.beginPath(); c.arc(0, -1, 4, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3fb0ff';
  c.beginPath(); c.arc(-18, 0, 3, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(18, 0, 3, 0, Math.PI * 2); c.fill();
  c.restore();
}

function takeCrown() {
  Profile.grant('crown');
  applySkinNow();
  refreshShop();
  refreshCoinHud();
  SFX.victory();
  Game.state = 'playing';
  hideScreens();
  const p = Game.player;
  spawnBurst(p.centerX, p.centerY, '#fff3b0', 34, 300, true);
  drawFloatText('CROWN OF POWER!', p.centerX, p.y - 40, '#ffe27a');
  // the doorway closes behind him - this can only be found once
  Game.secretPortal = null;
}

function leaveSecretChamber() {
  Game.state = 'playing';
  // grace period so the doorway does not instantly re-open while the
  // knight is still falling out of it
  Game.secretCooldown = 1.2;
  hideScreens();
}

// Stepping into the magic portal takes Sir Nova to the next level.
// Your hearts carry over - no free refill for moving forward!
function nextLevel() {
  const carriedHealth = Game.player.health;
  SFX.portal();
  // every coin picked up in this level is banked money (saved right
  // away, so progress survives R, menus and a page reload)
  cashOutRunCoins(Game.coinCount, false);   // coins still in hand are banked
  Game.runCoins = 0;
  // NOTE: Game.heartBought is deliberately KEPT here - the CRIMSON VOW's
  // heart travels with the run across levels (startLevel(..., true)).
  if (Game.currentLevel + 1 >= LEVELS.length) {
    Game.state = 'victory';
    SFX.victory();
    const p = LEVEL.portal;
    if (p) {
      spawnBurst(p.x + PORTAL_W / 2, p.y + PORTAL_H / 2, '#c9a0ff', 24, 280);
    } else {
      // boss level: celebrate right where Sir Nova stands
      spawnBurst(Game.player.centerX, Game.player.centerY, '#c9a0ff', 30, 320, true);
    }
    showScreen('victory');
    refreshCoinHud();
  } else {
    startLevel(Game.currentLevel + 1, true);
    Game.player.health = carriedHealth;
    if (carriedHealth > Game.player.maxHealth) Game.player.maxHealth = carriedHealth;
  }
}

// ---------------- update functions ----------------

function update(dt) {
  updateMovingPlatforms(dt);
  updatePlayer(dt);
  updateCrumblePlatforms(dt);
  updateCrackedPlatforms(dt);
  updateEnemies(dt);
  updateHealSlimes(dt);
  updateSnake(dt);
  updateSnakeSpits(dt);
  updateBoss(dt);
  updateHazards(dt);
  updateProjectiles(dt);
  updateParticles(dt);
  updateFloaters(dt);
  updateNovaFlash(dt);
  checkCollisions();
  updateCamera(dt);
  Game.secretCooldown = Math.max(0, Game.secretCooldown - dt);
}

// A moving platform glides back and forth along a horizontal rail.
function updateMoving(p, time) {
  const w = (p.speed || 60) / (p.range / 2); // angular frequency from px/s
  p.x = p.baseX + p.range / 2 + Math.sin(time * w + (p.phase || 0)) * (p.range / 2);
  p.rect = { x: p.x, y: p.y, w: p.w, h: p.h };
}

function updateMovingPlatforms(dt) {
  for (const p of Game.platforms) {
    if (p.type !== 'moving') continue;
    p.prevX = p.x;
    updateMoving(p, Game.time);
    p.dx = p.x - p.prevX; // frame-to-frame move, applied to the rider
  }
}

// Cracked platforms split into two tumbling halves when Sir Nova
// stands on them, then rebuild after a short wait.
function updateCrackedPlatforms(dt) {
  for (const p of Game.platforms) {
    if (p.type !== 'cracked') continue;
    if (p.state === 'solid' && p.touched) {
      p.state = 'splitting';
      p.timer = 0.3;
    } else if (p.state === 'splitting') {
      p.timer -= dt;
      if (p.timer <= 0) {
        p.state = 'broken';
        p.timer = 3.2;
        // the two halves fly apart and tumble into the void
        p.halves = [
          { x: p.x,         y: p.y, w: p.w / 2, h: p.h,
            vx: -(70 + Math.random() * 40), vy: -60, rot: 0, vr: -2.2 },
          { x: p.x + p.w / 2, y: p.y, w: p.w / 2, h: p.h,
            vx: 70 + Math.random() * 40,  vy: -60, rot: 0, vr: 2.2 },
        ];
        spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#b8c0ca', 10, 160, true);
      }
    } else if (p.state === 'broken') {
      p.timer -= dt;
      if (p.timer <= 0) {
        if (rectsOverlap(Game.player.rect, p.rect)) {
          p.timer = 0.1; // wait until Sir Nova is out of the way
        } else {
          p.state = 'solid';
        }
      }
    }
    p.touched = false; // set again by the player physics next frame

    // tumble the split halves (visual debris, no collision)
    for (const hf of p.halves) {
      hf.x += hf.vx * dt;
      hf.y += hf.vy * dt;
      hf.vy += 900 * dt;
      hf.rot += hf.vr * dt;
    }
    p.halves = p.halves.filter((hf) => hf.y < LEVEL.DEATH_Y + 200);
  }
}

// Crumbling platforms shake for a moment after Sir Nova lands on
// them, break, then rebuild themselves after a short wait.
function updateCrumblePlatforms(dt) {
  for (const p of Game.platforms) {
    if (p.type !== 'crumble') continue;
    if (p.state === 'solid' && p.touched) {
      p.state = 'shaking';
      p.timer = 0.55;
    } else if (p.state === 'shaking') {
      p.timer -= dt;
      if (p.timer <= 0) {
        p.state = 'broken';
        p.timer = 2.6;
        spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#c9b28a', 12, 170, true);
      }
    } else if (p.state === 'broken') {
      p.timer -= dt;
      if (p.timer <= 0) {
        if (rectsOverlap(Game.player.rect, p.rect)) {
          p.timer = 0.1; // wait until Sir Nova is out of the way
        } else {
          p.state = 'solid';
        }
      }
    }
    p.touched = false; // set again by the player physics next frame
  }
}

function updatePlayer(dt) {
  const p = Game.player;
  // riding a moving platform carries Sir Nova with it
  const gp = p.groundPlatform;
  if (gp && gp.type === 'moving') {
    p.x += gp.dx;
  }
  p.update(dt, Input, Game.platforms);
  // the buried snake's mound is solid ground you can stomp on
  snakeMoundScore(dt);
  // and it can tear a hole in the floor under your feet
  updateSnakeHole(dt);
  // in the boss level magic bolts slowly recharge (max LEVEL.limitedAmmo)
  if (Game.ammo !== null) {
    Game.ammo = Math.min(LEVEL.limitedAmmo, Game.ammo + dt / 1.5);
  }

  // hold-to-fire. The weapon decides the rate, the damage, the bolt
  // speed and the bolt size (big weapons = slow and hard-hitting).
  const hasAmmo = Game.ammo === null || Game.ammo >= 1;
  if (Input.isDown('shoot') && p.shootCooldown <= 0 && hasAmmo) {
    const wep = equippedWeapon();
    p.shootCooldown = wep.cooldown;
    p.shootFlash = 0.09;
    SFX.shoot();
    if (Game.ammo !== null) Game.ammo -= 1;
    Game.projectiles.push(new Projectile(
      p.centerX + p.facing * 30, p.y + 31, p.facing * wep.speed, 0, false));
  }

  // fell out of the world (into a pit)
  if (p.y > LEVEL.DEATH_Y) {
    const pitProof = !!(p.skin && p.skin.pitProof);
    // a pit-proof skin falls safely: no damage, just climb back out.
    // Falling into the first level's gap unlocks the secret dirty skin.
    if (!pitProof) damagePlayer(1, 0);
    if (Game.state === 'playing') { // damagePlayer may have ended the game
      p.respawn();
      spawnBurst(p.centerX, p.centerY, '#9fd8ff', 10, 180);
      snapCamera();
    }
    if (!Profile.owns('dirty')) {
      Profile.grant('dirty');
      if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock();
      drawFloatText('DIRTY SKIN FOUND!', p.centerX, p.y - 40, '#cdbb8a');
      if (typeof refreshShop === 'function') refreshShop();
    }
  }
}

function updateEnemies(dt) {
  for (const e of Game.enemies) {
    e.update(dt);
    if (e.dead || e.kind !== 'laser') continue;
    // laser slimes snipe at Sir Nova from far away
    const dx = Game.player.centerX - (e.x + e.w / 2);
    const dy = Game.player.centerY - (e.y + e.h / 2);
    const dist = Math.hypot(dx, dy);
    if (e.shootCooldown <= 0 && dist > 60 && dist < 700) {
      e.shootCooldown = 1.8 + Math.random() * 0.6;
      const nx = dx / dist;
      const ny = dy / dist;
      // fire from the slime's edge so the bolt never spawns inside it
      Game.projectiles.push(new Projectile(
        e.x + e.w / 2 + nx * 30, e.y + e.h / 2 + ny * 30,
        nx * 420, ny * 420, true));
      spawnBurst(e.x + e.w / 2 + nx * 36, e.y + e.h / 2 + ny * 36, '#9f7fff', 4, 90);
    }
  }
}

// Gray shooters only snap back: every bolt that lands on one has a 20%
// chance to make it fire a hostile bolt straight at Sir Nova. `enemy`
// is the slime that was just hit (may already be dead - it fires with
// its last breath, which is exactly the nasty part).
function graySlimeCounterFire(enemy) {
  if (!enemy || enemy.kind !== 'shooter') return;
  if (enemy.counterCooldown > 0) return;
  if (Math.random() >= 0.2) return;          // 20% per hit
  const p = Game.player;
  if (!p || Game.state !== 'playing') return;
  const ox = enemy.x + enemy.w / 2;
  const oy = enemy.y + enemy.h / 2;
  const dx = p.centerX - ox;
  const dy = p.centerY - oy;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;
  Game.projectiles.push(new Projectile(
    ox + nx * 34, oy + ny * 34, nx * 470, ny * 470, true, 'gray'));
  enemy.counterCooldown = 1.0;
  spawnBurst(ox + nx * 40, oy + ny * 40, '#dfe3ea', 5, 110);
}

// ---------------- THE BURROWER (level 14) ----------------

function updateSnake(dt) {
  const s = Game.snake;
  if (!s) return;
  s.update(dt, Game.player, Game);
}

// The snake swallowed Sir Nova. He wakes at the start of the level -
// unless that was his last heart, and then it is game over.
Game.onSnakeEat = function () {
  const p = Game.player;
  Game.snakeEaten = true;
  SFX.hurt();
  spawnBurst(p.centerX, p.centerY, '#7fbf4a', 24, 280, true);
  drawFloatText('SWALLOWED!', p.centerX, p.y - 40, '#8fc45a');
  p.health -= 1;
  if (p.health <= 0) {
    p.health = 0;
    gameOver();
    return;
  }
  // back to the start of the level, with the hearts he has left
  p.x = p.spawnX;
  p.y = p.spawnY;
  p.vx = 0;
  p.vy = 0;
  p.invuln = 1.5;
  snapCamera();
  spawnBurst(p.centerX, p.centerY, '#9fd8ff', 14, 200);
};

// The last coin is chained to the sunken coil pole. It cannot be taken
// until the snake that guards it is dead.
function snakeGuardsCoin(c) {
  const s = Game.snake;
  if (!s || s.dead || !s.coin) return false;
  return Math.abs(c.x - s.coin.x) < 40 && Math.abs(c.y - s.coin.y) < 40;
}

// A hidden coin stays out of reach: solid while the snake lives.
function guardedCoinSpot(c) {
  if (snakeGuardsCoin(c)) {
    return { x: c.x - 26, y: c.y - 26, w: 52, h: 52, real: true };
  }
  return { x: c.x - 13, y: c.y - 13, w: 26, h: 26, real: false };
}

// CRIMSON VOW's bargain: spend the run's coins for a permanent-for-this-
// run extra heart. The bank balance drops by the price, the heart stays
// as long as this run does.
function buyHeartForCoins() {
  const p = Game.player;
  Game.heartBought = true;
  drawFloatText('-50 COINS', p.centerX, p.y - 68, '#ff9d9d');
  Profile.loseCoins(COINS_PER_HEART);
  p.health += 1;
  p.maxHealth += 1;
  SFX.heal();
  spawnBurst(p.centerX, p.centerY, '#ff8a7a', 18, 220, true);
  drawFloatText('+1 HEART!', p.centerX, p.y - 44, '#ffb6b6');
}

// Bank the coins picked up during this run. If the CRIMSON VOW already
// bought its heart, the excess of this run is what makes it up - up to
// the price, never into negative money.
function cashOutRunCoins(amount, pocket) {
  let gain = amount;
  if (Game.heartBought) {
    // the 50 already went to the heart - don't bank them twice
    gain = Math.min(Math.max(0, gain - COINS_PER_HEART), COINS_PER_HEART);
  }
  if (gain > 0) {
    if (pocket) Profile.coins += gain;
    else Profile.addCoins(gain);
    refreshCoinHud();
  }
}

// The bought heart is a run-only loan: it fades the moment the run
// ends (a manually picked level, the menu, R or a page reload).
// NOTE: this does NOT touch the player - startLevel()/resetLevel() build
// a fresh knight anyway, and clearRunHeart runs before that.
function clearRunHeart() {
  Game.heartBought = false;
  Game.runCoins = 0;
}

// THE BURROWER's mound is solid ground while it is buried: Sir Nova can
// stand on the sand and stomp the snake to hurt it. Returns true when the
// knight landed on the mound this frame.
function snakeMoundScore(dt) {
  const s = Game.snake;
  if (!s) return false;
  s.stompTimer = Math.max(0, s.stompTimer - dt);
  const m = s.moundRect;
  if (!m) { s.onMound = false; return false; }
  const p = Game.player;
  const feet = p.y + p.h;
  const overlapX = p.centerX > m.x && p.centerX < m.x + m.w;
  const standing = overlapX && feet >= m.y - 6 && feet <= m.y + m.h;
  if (!standing) { s.onMound = false; return false; }

  // found a foothold: ride the top of the mound
  if (!s.onMound) {
    // only a real landing (falling) counts as a stomp, not walking in
    if (p.vy > 120) stompSnake(m);
    s.onMound = true;
  }
  if (p.vy > 0) {
    p.y = m.y - p.h;
    p.vy = 0;
    p.onGround = true;
  }
  Game.snakeMound = m;
  return true;
}

// A stomp on the buried snake. Cheap damage - the pole is the only way
// to get close while it is down, so this is the patient route.
function stompSnake(m) {
  const s = Game.snake;
  if (!s || s.dead) return;
  s.stompTimer = 0.25;
  const killed = s.takeStomp(2);
  SFX.hit ? SFX.hit() : SFX.enemyDie();
  spawnBurst(s.cx, m.y + 4, '#c9a46a', 12, 180, true);
  drawFloatText('-2', s.cx, m.y - 26, '#ffe0a8');
  if (killed) {
    SFX.bossDie();
    spawnBurst(s.cx, s.y - 20, '#7fbf4a', 30, 320, true);
    spawnBurst(s.cx, s.y - 20, '#c9a46a', 24, 260, true);
    drawFloatText('THE BURROWER IS SLAIN!', s.cx, s.y - 160, '#c8ff9a');
    SFX.unlock();
  }
}

// Sand platform the snake's hole is torn through.
const SNAKE_FLOOR = { x: 0, y: 620, w: 3200, h: 100 };

// The Burrower tears a hole in the sand floor under Sir Nova. The hole
// grows open, swallows him if he is standing on it, then closes again.
Game.snakeTearHole = function (s) {
  const p = Game.player;
  const cx = clamp(p.centerX, SNAKE_FLOOR.x + 50, SNAKE_FLOOR.x + SNAKE_FLOOR.w - 50);
  s.hole = { x: cx - 55, w: 110, y: SNAKE_FLOOR.y, timer: 3.4, open: 0 };
  SFX.slam && SFX.slam();
  spawnBurst(cx, SNAKE_FLOOR.y, '#c9a46a', 14, 200, true);
  drawFloatText('THE SAND GIVES WAY!', cx, SNAKE_FLOOR.y - 40, '#ffe0a8');
};

// Punches the teared hole through the floor's collision box and keeps it
// closing/opening. Returns how deep the hole has grown (0..1).
function updateSnakeHole(dt) {
  const s = Game.snake;
  const floor = Game.platforms.find(p => p.type === 'grass' && p.y === 620 && p.w >= 3000);
  if (!floor) return 0;
  if (!s || !s.hole) {
    floor.gap = null;
    return 0;
  }
  const h = s.hole;
  // grow fast, hold, then close
  const grow = Math.min(1, (3.4 - h.timer) / 0.45);
  const shut = Math.max(0, (h.timer - 0.9) / 0.9);
  h.open = Math.min(grow, shut);
  const half = (h.w / 2) * h.open;
  floor.gap = half > 4 ? { x: h.x + h.w / 2 - half, w: half * 2 } : null;
  return h.open;
}

// The floor platform can be split around the teared hole.
function floorCollisionRects(p) {
  if (!p.gap) return [p.rect];
  const g = p.gap;
  return [
    { x: p.rect.x, y: p.rect.y, w: Math.max(0, g.x - p.rect.x), h: p.rect.h },
    { x: g.x + g.w, y: p.rect.y, w: Math.max(0, p.rect.x + p.rect.w - (g.x + g.w)), h: p.rect.h },
  ];
}

// Acid globs spat by THE BURROWER. They arc, leaving a fizzing trail,
// and splash on any solid ground.
Game.spits = [];
Game.snakeSpits = [];

Game.spawnSnakeSpit = function (x, y, vx, vy, g) {
  Game.snakeSpits.push({
    x, y, vx, vy, g: g || 1500,
    age: 0, life: 4,
    trail: [],
    dead: false,
    r: 9,
  });
};

function updateSnakeSpits(dt) {
  for (const s of Game.snakeSpits) {
    s.age += dt;
    if (s.age > s.life) { s.dead = true; continue; }
    s.trail.push({ x: s.x, y: s.y, life: 0.32 });
    if (s.trail.length > 14) s.trail.shift();
    for (const tp of s.trail) tp.life -= dt;
    s.vy += s.g * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    // splash on solid ground
    const box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 };
    for (const p of Game.platforms) {
      if (!platformSolid(p)) continue;
      const boxes = (typeof floorCollisionRects === 'function' && p.gap)
        ? floorCollisionRects(p) : [p.rect];
      let hitPlat = false;
      for (const b of boxes) {
        if (rectsOverlap(box, b)) { hitPlat = true; break; }
      }
      if (hitPlat) {
        s.dead = true;
        spawnBurst(s.x, s.y, '#b6ff4a', 9, 170, true);
        break;
      }
    }
    if (s.y > LEVEL.DEATH_Y) s.dead = true;

    // hits Sir Nova
    const p = Game.player;
    if (!s.dead && Game.state === 'playing' && p.invuln <= 0 &&
        rectsOverlap(box, p.rect)) {
      s.dead = true;
      spawnBurst(s.x, s.y, '#b6ff4a', 14, 220, true);
      damagePlayer(1, s.vx >= 0 ? 1 : -1);
    }
  }
  Game.snakeSpits = Game.snakeSpits.filter((s) => !s.dead);
}

function drawSnakeSpits(ctx) {
  for (const s of Game.snakeSpits) {
    // fizzing trail
    for (const tp of s.trail) {
      if (tp.life <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, tp.life / 0.32) * 0.5;
      ctx.fillStyle = '#8fe03a';
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, 5 * (tp.life / 0.32), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // glow
    ctx.save();
    ctx.shadowColor = 'rgba(180, 255, 80, 0.95)';
    ctx.shadowBlur = 20;
    const g = ctx.createRadialGradient(s.x - 2, s.y - 2, 1, s.x, s.y, s.r + 4);
    g.addColorStop(0, '#f4ffc8');
    g.addColorStop(0.45, '#c6ff4a');
    g.addColorStop(1, '#5e9d12');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + Math.sin(s.age * 24) * 1.2, 0, Math.PI * 2);
    ctx.fill();
    // drip
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#9be62f';
    ctx.beginPath();
    ctx.arc(s.x - s.vx * 0.012, s.y - s.vy * 0.012, s.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Green heal slimes wander slowly; walk into one to regain a heart.
function updateHealSlimes(dt) {
  for (const hs of Game.healSlimes) hs.update(dt);
  Game.healSlimes = Game.healSlimes.filter((hs) => !hs.used);
}

// ---------------- the boss ----------------

function updateBoss(dt) {
  const b = Game.boss;
  if (!b || b.dead) return;
  b.update(dt, Game.player);

  // dust burst where the leap slams down
  if (b.landed) {
    b.landed = false;
    SFX.slam();
    spawnBurst(b.x + b.w / 2, b.y + b.h, '#8a7a9f', 14, 220, true);
  }

  // pick an attack while standing on the ground (fast!)
  if (b.state !== 'ground') return;
  b.attackTimer -= dt;
  if (b.attackTimer > 0) return;
  b.attackTimer = 1.2 + Math.random() * 0.6;
  const roll = Math.random();
  if (roll < 0.3) {
    bossFireAttack(b);
  } else if (roll < 0.6) {
    bossLaserAttack(b);
  } else if (roll < 0.8) {
    bossWallAttack(b);
  } else {
    bossJumpAttack(b);
  }
}

// three fireballs in a spread aimed at Sir Nova
function bossFireAttack(b) {
  const px = b.centerX;
  const py = b.y + b.h * 0.35;
  const dx = Game.player.centerX - px;
  const dy = Game.player.centerY - py;
  const base = Math.atan2(dy, dx);
  for (const off of [-0.22, 0, 0.22]) {
    Game.projectiles.push(new Projectile(
      px, py, Math.cos(base + off) * 460, Math.sin(base + off) * 460, true, 'fire'));
  }
  SFX.bossFire();
}

// a fast homing laser that chases Sir Nova for the first moments
// of its flight - keep moving to shake it off!
function bossLaserAttack(b) {
  const px = b.centerX;
  const py = b.y + b.h * 0.35;
  const dx = Game.player.centerX - px;
  const dy = Game.player.centerY - py;
  const dist = Math.hypot(dx, dy) || 1;
  Game.projectiles.push(new Projectile(
    px, py, dx / dist * 540, dy / dist * 540, true, 'laser', 3.4));
  SFX.bossLaser();
}

// a big leap that comes down right where Sir Nova is standing
function bossJumpAttack(b) {
  const dx = Game.player.centerX - b.centerX;
  b.vx = clamp(dx / 0.7, -520, 520);
  b.vy = -820;
  b.state = 'air';
}

// the sky splits: stone walls crash down around where Sir Nova
// stands - a shadow on the ground warns where they will land
function bossWallAttack(b) {
  const px = Game.player.centerX;
  for (const tx of [px - 30, px + 90]) {
    Game.hazards.push({
      x: clamp(tx, 30, LEVEL.WORLD_WIDTH - 80),
      y: -260, w: 54, h: 230,
      vy: 1150, state: 'falling', timer: 0,
    });
  }
  SFX.bossFire();
}

// Falling stone walls called down by the boss. They hurt Sir Nova
// while falling, slam into the ground, then crumble away.
function updateHazards(dt) {
  for (const hz of Game.hazards) {
    if (hz.state === 'falling') {
      hz.y += hz.vy * dt;
      const p = Game.player;
      if (Game.state === 'playing' && p.invuln <= 0 &&
          rectsOverlap(p.rect, { x: hz.x, y: hz.y, w: hz.w, h: hz.h })) {
        damagePlayer(1, p.centerX < hz.x + hz.w / 2 ? -1 : 1);
      }
      // the boss arena has one solid floor at y = 620
      if (hz.y + hz.h >= 620) {
        hz.y = 620 - hz.h;
        hz.state = 'landed';
        hz.timer = 1.0;
        SFX.slam();
        spawnBurst(hz.x + hz.w / 2, 620, '#8a7a9f', 12, 200, true);
      }
    } else {
      hz.timer -= dt;
    }
  }
  Game.hazards = Game.hazards.filter((hz) => hz.state === 'falling' || hz.timer > 0);
}

// the boss goes down - the blue coin is free!
function bossDefeated() {
  const b = Game.boss;
  b.dead = true;
  SFX.bossDie();
  spawnBurst(b.centerX, b.y + b.h / 2, '#c9a0ff', 30, 320, true);
  spawnBurst(b.centerX, b.y + b.h / 2, '#ffd23f', 20, 260, true);
  Game.blueCoin.unlocked = true;
  SFX.unlock();
}

function updateProjectiles(dt) {
  for (const pr of Game.projectiles) pr.update(dt);
  Game.projectiles = Game.projectiles.filter((pr) => !pr.dead);
}

function updateParticles(dt) {
  for (const pt of Game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += pt.gravity * dt;
    pt.life -= dt;
  }
  Game.particles = Game.particles.filter((pt) => pt.life > 0);
}

// EVERY slime on the level takes a hit. This one is fired by the CRIMSON
// skin. Safe to call when the array is empty.
function novaAllSlimes() {
  let killed = 0;
  for (const e of Game.enemies) {
    if (e.dead) continue;
    e.takeHit();
    spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#ff6b5e', 10, 220);
    if (e.dead) { killed++; SFX.enemyDie(); }
  }
  Game.novaFlash = 0.35;
  SFX.bossFire();
  if (Game.player) drawFloatText('SLIME NOVA!', Game.player.centerX, Game.player.y - 30, '#ff8a7a');
  if (killed > 0) {
    Profile.addCoins(killed); // each slime that pops drops a coin
    refreshCoinHud();
  }
}
function drawFloatText(text, x, y, color) {
  Game.floaters.push({ text, x, y, color, life: 1.0, maxLife: 1.0 });
}

function updateFloaters(dt) {
  for (const f of Game.floaters) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  Game.floaters = Game.floaters.filter((f) => f.life > 0);
}

function updateNovaFlash(dt) {
  Game.novaFlash = Math.max(0, Game.novaFlash - dt);
}

function drawFloaters() {
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of Game.floaters) {
    ctx.globalAlpha = Math.min(1, (f.life / f.maxLife) * 1.6);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20, 15, 40, 0.85)';
    ctx.fillStyle = f.color;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function updateCamera(dt) {
  // keep Sir Nova near the center, clamped to the level edges
  const target = clamp(Game.player.centerX - VIEW_W / 2, 0, LEVEL.WORLD_WIDTH - VIEW_W);
  Game.cameraX += (target - Game.cameraX) * Math.min(1, dt * 8);
}

function snapCamera() {
  Game.cameraX = clamp(Game.player.centerX - VIEW_W / 2, 0, LEVEL.WORLD_WIDTH - VIEW_W);
}

// Entity-vs-entity interactions.
function checkCollisions() {
  const p = Game.player;

  // projectiles vs enemies and platforms (hostile bolts never hurt slimes)
  for (const pr of Game.projectiles) {
    if (pr.dead || pr.hostile) continue;

    let hit = null;
    for (const e of Game.enemies) {
      if (!e.dead && rectsOverlap(pr.rect, e.rect)) { hit = e; break; }
    }
    if (hit) {
      pr.dead = true;
      hit.takeHit(pr.damage || 1);
      graySlimeCounterFire(hit); // gray slimes may snap back (20%)
      if (pr.knock) hit.knockback(pr.knock);
      const big = pr.damage || 1;
      // big bolts kick a bit of gravity so heavy weapons feel heavy
      spawnBurst(pr.x, pr.y, pr.trailColor || '#8fdcff',
        5 + big * 2, 150 + big * 25, big >= 3);
      if (big > 1) {
        drawFloatText('-' + big, hit.x + hit.w / 2, hit.y - 8, pr.headColor || '#ffffff');
      }
      if (hit.dead) {
        SFX.enemyDie();
        spawnBurst(hit.x + hit.w / 2, hit.y + hit.h / 2, '#ff9d47', 18, 260);
      }
      // CRIMSON GUARD: 5% chance this bolt blasts every slime on the level
      const skin = p.skin || SKINS[0];
      if (skin.novaChance && Math.random() < skin.novaChance) novaAllSlimes();
      continue;
    }

    // player bolts vs THE BURROWER's head (only while it is above sand)
    const sn = Game.snake;
    if (sn && !sn.dead && sn.rect && rectsOverlap(pr.rect, sn.rect)) {
      pr.dead = true;
      const hurt = pr.damage || 1;
      const killed = sn.takeHit(hurt);
      spawnBurst(pr.x, pr.y, '#8fc45a', 6 + hurt * 2, 160 + hurt * 25);
      drawFloatText('-' + hurt, sn.cx, sn.y - sn.h * sn.rise - 10, '#c8ff9a');
      if (killed) {
        SFX.bossDie();
        spawnBurst(sn.cx, sn.y - 20, '#7fbf4a', 30, 320, true);
        spawnBurst(sn.cx, sn.y - 20, '#c9a46a', 24, 260, true);
        drawFloatText('THE BURROWER IS SLAIN!', sn.cx, sn.y - 160, '#c8ff9a');
        // the last coin is free now
        SFX.unlock();
      }
      continue;
    }

    // player bolts vs the boss
    const b = Game.boss;
    if (b && !b.dead && rectsOverlap(pr.rect, b.rect)) {
      pr.dead = true;
      for (let i = 0; i < (pr.damage || 1); i++) b.takeHit();
      SFX.bossHit();
      spawnBurst(pr.x, pr.y, pr.headColor || '#c9a0ff', 6, 160);
      if (b.hp <= 0) bossDefeated();
      continue;
    }

    for (const plat of Game.platforms) {
      if (!platformSolid(plat)) continue;
      if (rectsOverlap(pr.rect, plat.rect)) {
        pr.dead = true;
        spawnBurst(pr.x, pr.y, '#8fdcff', 6, 140);
        break;
      }
    }
  }
  Game.projectiles = Game.projectiles.filter((pr) => !pr.dead);
  Game.enemies = Game.enemies.filter((e) => !e.dead);

  // player vs enemies (touching a slime hurts)
  if (p.invuln <= 0 && Game.state === 'playing') {
    // a buried snake is a sand mound, not a body: you stand on it,
    // you do not get swallowed by it
    const sn = Game.snake;
    if (!(sn && !sn.dead && sn.onMound && sn.rise < 0.5)) {
      for (const e of Game.enemies) {
        if (rectsOverlap(p.rect, e.rect)) {
          // knock the player away from the enemy
          damagePlayer(1, e.x + e.w / 2 < p.centerX ? 1 : -1);
          break;
        }
      }
    }
  }

  // player vs coins
  for (const c of Game.coins) {
    if (c.collected) continue;
    const coinRect = { x: c.x - 13, y: c.y - 13, w: 26, h: 26 };
    if (snakeGuardsCoin(c)) {
      if (rectsOverlap(p.rect, coinRect)) {
        drawFloatText('KILL THE SNAKE!', c.x, c.y - 40, '#d9c2a0');
      }
      continue;
    }
    if (rectsOverlap(p.rect, coinRect)) {
      c.collected = true;
      Game.coinCount += 1;
      Profile.addCoins(1); // the coin is also money for the skin shop
      Game.runCoins += 1;  // the CRIMSON VOW counts these
      SFX.coin();
      spawnBurst(c.x, c.y, '#ffd23f', 10, 180);
    }
  }

  // CRIMSON VOW: 50 coins in one run buys one extra heart
  const skin = p.skin || SKINS[0];
  if (skin.coinHeartBonus && !Game.heartBought &&
      Game.runCoins >= COINS_PER_HEART) {
    buyHeartForCoins();
  }

  // hostile laser bolts hurt Sir Nova
  for (const pr of Game.projectiles) {
    if (pr.dead || !pr.hostile) continue;
    if (p.invuln <= 0 && rectsOverlap(pr.rect, p.rect)) {
      pr.dead = true;
      damagePlayer(1, pr.vx >= 0 ? 1 : -1);
    }
  }
  Game.projectiles = Game.projectiles.filter((pr) => !pr.dead);

  // touching the giant boss hurts
  const boss = Game.boss;
  if (boss && !boss.dead && p.invuln <= 0 && Game.state === 'playing' &&
      rectsOverlap(p.rect, boss.rect)) {
    damagePlayer(1, p.centerX < boss.centerX ? -1 : 1);
  }

  // green heal slimes: walk into one to regain a heart (they wait
  // around while Sir Nova is at full health)
  for (const hs of Game.healSlimes) {
    if (!hs.used && p.health < p.maxHealth && rectsOverlap(p.rect, hs.rect)) {
      p.health += 1;
      hs.used = true;
      SFX.heal();
      spawnBurst(hs.x + hs.w / 2, hs.y, '#7ee85a', 12, 180);
    }
  }

  // the hidden doorway above the blue coin: only a double jump reaches
  // it, and it is gone forever once the crown has been taken
  if (Game.state === 'playing' && Game.secretCooldown <= 0 &&
      secretPortalUnlocked()) {
    const sp = Game.secretPortal;
    if (rectsOverlap(p.rect, { x: sp.x, y: sp.y, w: sp.w, h: sp.h })) {
      enterSecretChamber();
      return;
    }
  }

  // the blue coin: guarded while the boss lives, and taking it ends
  // the level - this is what the Obsidian King does not want!
  const bc = Game.blueCoin;
  if (bc && !bc.taken && bc.unlocked && Game.state === 'playing' &&
      rectsOverlap(p.rect, { x: bc.x - 16, y: bc.y - 16, w: 32, h: 32 })) {
    bc.taken = true;
    spawnBurst(bc.x, bc.y, '#4fa8ff', 20, 260);
    nextLevel();
  }

  // player vs the portal (next level) - the portal only opens once
  // EVERY coin in the level has been collected. Checked last on purpose.
  if (Game.state === 'playing') {
    const pt = LEVEL.portal;
    const portalLocked = pt && Game.coinCount < Game.coins.length;
    if (pt && !portalLocked &&
        rectsOverlap(p.rect, { x: pt.x, y: pt.y, w: PORTAL_W, h: PORTAL_H })) {
      nextLevel();
    }
  }
}

function damagePlayer(amount, knockDir) {
  const p = Game.player;
  if (p.invuln > 0) return;

  const skin = p.skin || SKINS[0];

  // OBSIDIAN KNIGHT: 30% chance the hit glances off completely
  if (skin.dodgeChance && Math.random() < skin.dodgeChance) {
    p.invuln = 0.5;
    SFX.heal();
    spawnBurst(p.centerX, p.centerY, '#c9a0ff', 14, 220);
    drawFloatText('DODGED!', p.centerX, p.y - 30, '#d9c2ff');
    return;
  }

  p.health -= amount;
  p.invuln = 1.2;
  p.vx = knockDir * 260;
  p.vy = -320;
  SFX.hurt();
  spawnBurst(p.centerX, p.centerY, '#ff6b6b', 10, 200);

  // getting hurt costs money: one coin per hit
  if (Profile.coins > 0) {
    Profile.loseCoins(1);
    drawFloatText('-1 COIN', p.centerX, p.y - 30, '#ff9d9d');
    refreshCoinHud();
  }

  // EMERALD RANGER: 10% chance to regain a heart after being hurt
  if (skin.healChance && Math.random() < skin.healChance && p.health < p.maxHealth) {
    p.health += 1;
    SFX.heal();
    spawnBurst(p.centerX, p.centerY - 10, '#7ee85a', 12, 180);
    drawFloatText('+1 HEART', p.centerX, p.y - 52, '#bfe08f');
  }

  if (p.health <= 0) gameOver();
}

// ---------------- particles ----------------

function spawnBurst(x, y, color, count, speed, strongGravity = false) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.6);
    Game.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - (strongGravity ? 80 : 30),
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
      size: 2 + Math.random() * 3,
      color,
      gravity: strongGravity ? 650 : 150,
    });
  }
}

// ---------------- rendering ----------------

let skyCache = null; // { levelIndex, gradient } - one gradient per level

function render() {
  drawSky();

  const cam = Game.cameraX;

  // background layers, each scrolling slower than the world (parallax)
  drawClouds(cam * 0.3);
  drawHills(LEVEL.hillsFar, cam * 0.45, LEVEL.sky.hillFar);
  drawHills(LEVEL.hillsNear, cam * 0.65, LEVEL.sky.hillNear);

  // the game world
  ctx.save();
  ctx.translate(-cam, 0);
  drawPlatforms();
  drawCoins();
  drawPortal();
  for (const e of Game.enemies) e.draw(ctx, Game.time);
  for (const hs of Game.healSlimes) hs.draw(ctx, Game.time);
  if (Game.boss && !Game.boss.dead) Game.boss.draw(ctx, Game.time);
  drawSnakeBehind(ctx);
  drawHazards();
  drawSecretPortal();
  drawBlueCoin();
  for (const pr of Game.projectiles) pr.draw(ctx);
  Game.player.draw(ctx);
  drawSnakeFront(ctx);
  drawParticles();
  drawFloaters();
  ctx.restore();

  drawUI();

  // crimson nova: a red flash over the whole scene
  if (Game.novaFlash > 0) {
    ctx.fillStyle = 'rgba(255, 90, 80, ' + Math.min(0.45, Game.novaFlash) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawSky() {
  if (!skyCache || skyCache.levelIndex !== Game.currentLevel) {
    const s = LEVEL.sky;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, s.top);
    g.addColorStop(0.65, s.mid);
    g.addColorStop(1, s.bottom);
    skyCache = { levelIndex: Game.currentLevel, gradient: g };
  }
  ctx.fillStyle = skyCache.gradient;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // sun (almost fixed to the screen, tiny parallax)
  const sunX = 1020 - Game.cameraX * 0.06;
  ctx.fillStyle = 'rgba(255, 236, 150, 0.35)';
  ctx.beginPath();
  ctx.arc(sunX, 95, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = LEVEL.sky.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, 95, 38, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(shift) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  for (const c of LEVEL.clouds) {
    const x = c.x - shift;
    if (x < -160 || x > VIEW_W + 160) continue;
    ctx.beginPath();
    ctx.ellipse(x, c.y, 46 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 30 * c.s, c.y - 8 * c.s, 30 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 32 * c.s, c.y - 4 * c.s, 26 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(list, shift, color) {
  ctx.fillStyle = color;
  for (const h of list) {
    const x = h.x - shift;
    const rx = h.w / 2;
    if (x + rx < -50 || x - rx > VIEW_W + 50) continue;
    ctx.beginPath();
    ctx.ellipse(x, 640, rx, h.h, 0, Math.PI, Math.PI * 2); // top half = hill
    ctx.fill();
  }
}

function drawPlatforms() {
  for (const p of Game.platforms) {
    if (p.type === 'grass') drawGrassPlatform(p);
    else if (p.type === 'crumble') drawCrumblePlatform(p);
    else if (p.type === 'cracked') drawCrackedPlatform(p);
    else if (p.type === 'moving') drawMovingPlatform(p);
    else drawStonePlatform(p);
  }
}

function drawGrassPlatform(p) {
  // dirt body
  ctx.fillStyle = '#8a5a33';
  ctx.strokeStyle = '#5f3d1f';
  ctx.lineWidth = 3;
  beginRoundRect(p.x, p.y, p.w, p.h, 10);
  ctx.fill();
  ctx.stroke();

  // grass lip on top (slightly wider than the dirt)
  ctx.fillStyle = '#4fc44f';
  ctx.strokeStyle = '#2f8f34';
  beginRoundRect(p.x - 4, p.y - 6, p.w + 8, 20, 8);
  ctx.fill();
  ctx.stroke();
}

function drawStonePlatform(p) {
  ctx.fillStyle = '#a9b2bd';
  ctx.strokeStyle = '#6b7683';
  ctx.lineWidth = 3;
  beginRoundRect(p.x, p.y, p.w, p.h, 8);
  ctx.fill();
  ctx.stroke();

  // top highlight
  ctx.fillStyle = '#c7cfd8';
  beginRoundRect(p.x + 3, p.y + 3, p.w - 6, 7, 4);
  ctx.fill();

  // brick seams
  ctx.strokeStyle = 'rgba(90, 100, 115, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + 8, p.y + p.h / 2);
  ctx.lineTo(p.x + p.w - 8, p.y + p.h / 2);
  for (let bx = p.x + 30; bx < p.x + p.w - 10; bx += 34) {
    ctx.moveTo(bx, p.y + 4);
    ctx.lineTo(bx, p.y + p.h / 2);
  }
  ctx.stroke();
}

function drawCrumblePlatform(p) {
  // while broken only a faint ghost shows where it will return
  if (p.state === 'broken') {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = '#8a7a5c';
    ctx.lineWidth = 2;
    beginRoundRect(p.x, p.y, p.w, p.h, 8);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // shaking platforms tremble from side to side
  const jitter = p.state === 'shaking' ? Math.sin(Game.time * 45) * 2.5 : 0;
  ctx.save();
  ctx.translate(jitter, 0);

  ctx.fillStyle = '#c9b28a';
  ctx.strokeStyle = '#8a7a5c';
  ctx.lineWidth = 3;
  beginRoundRect(p.x, p.y, p.w, p.h, 8);
  ctx.fill();
  ctx.stroke();

  // cracks (glaring while shaking)
  ctx.strokeStyle = p.state === 'shaking' ? 'rgba(90, 70, 40, 0.95)' : 'rgba(90, 70, 40, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + p.w * 0.3, p.y + 2);
  ctx.lineTo(p.x + p.w * 0.45, p.y + p.h - 3);
  ctx.moveTo(p.x + p.w * 0.55, p.y + 2);
  ctx.lineTo(p.x + p.w * 0.62, p.y + p.h - 3);
  ctx.moveTo(p.x + p.w * 0.75, p.y + 3);
  ctx.lineTo(p.x + p.w * 0.7, p.y + p.h * 0.5);
  ctx.stroke();
  ctx.restore();
}

function drawCrackedPlatform(p) {
  // tumbling halves after the split (debris, no collision)
  for (const hf of p.halves) {
    ctx.save();
    ctx.translate(hf.x + hf.w / 2, hf.y + hf.h / 2);
    ctx.rotate(hf.rot);
    ctx.fillStyle = '#9aa4b0';
    ctx.strokeStyle = '#5f6a76';
    ctx.lineWidth = 3;
    beginRoundRect(-hf.w / 2, -hf.h / 2, hf.w, hf.h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // while broken only a faint ghost shows where it will return
  if (p.state === 'broken') {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = '#5f6a76';
    ctx.lineWidth = 2;
    beginRoundRect(p.x, p.y, p.w, p.h, 8);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // splitting platforms tremble like the ground is giving way
  const jitter = p.state === 'splitting' ? Math.sin(Game.time * 50) * 2.5 : 0;
  ctx.save();
  ctx.translate(jitter, 0);

  // pale slab
  ctx.fillStyle = '#9aa4b0';
  ctx.strokeStyle = '#5f6a76';
  ctx.lineWidth = 3;
  beginRoundRect(p.x, p.y, p.w, p.h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b8c0ca';
  beginRoundRect(p.x + 3, p.y + 3, p.w - 6, 6, 3);
  ctx.fill();

  // jagged crack down the middle (widens while splitting)
  const midX = p.x + p.w / 2;
  ctx.strokeStyle = p.state === 'splitting' ? '#3a2020' : '#4a4038';
  ctx.lineWidth = p.state === 'splitting' ? 3.5 : 2;
  ctx.beginPath();
  ctx.moveTo(midX - 6, p.y + 2);
  ctx.lineTo(midX + 5, p.y + p.h * 0.35);
  ctx.lineTo(midX - 4, p.y + p.h * 0.6);
  ctx.lineTo(midX + 6, p.y + p.h - 2);
  ctx.stroke();
  ctx.restore();
}

function drawMovingPlatform(p) {
  // faint rail showing the glide path
  ctx.save();
  ctx.strokeStyle = 'rgba(90, 100, 115, 0.45)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(p.baseX + 10, p.y + p.h / 2);
  ctx.lineTo(p.baseX + p.range + p.w - 10, p.y + p.h / 2);
  ctx.stroke();
  ctx.restore();

  // wooden platform
  ctx.fillStyle = '#a8783c';
  ctx.strokeStyle = '#6e4a20';
  ctx.lineWidth = 3;
  beginRoundRect(p.x, p.y, p.w, p.h, 8);
  ctx.fill();
  ctx.stroke();

  // plank lines
  ctx.strokeStyle = 'rgba(110, 74, 32, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let bx = p.x + 24; bx < p.x + p.w - 10; bx += 24) {
    ctx.moveTo(bx, p.y + 3);
    ctx.lineTo(bx, p.y + p.h - 3);
  }
  ctx.stroke();

  // little wheels underneath
  ctx.fillStyle = '#5a4020';
  for (const wx of [p.x + 14, p.x + p.w - 14]) {
    ctx.beginPath();
    ctx.arc(wx, p.y + p.h + 4, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPortal() {
  const pt = LEVEL.portal;
  if (!pt) return;
  const cx = pt.x + PORTAL_W / 2;
  const cy = pt.y + PORTAL_H / 2;
  const t = Game.time;
  const coinsLeft = Game.coins.length - Game.coinCount;
  const locked = coinsLeft > 0;

  // glowing swirl body (dim gray while it is locked)
  ctx.save();
  ctx.shadowColor = locked ? 'rgba(90, 90, 110, 0.6)' : 'rgba(150, 100, 255, 0.9)';
  ctx.shadowBlur = locked ? 8 : 22;
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, PORTAL_H / 2);
  if (locked) {
    grad.addColorStop(0, '#c8c8d4');
    grad.addColorStop(0.55, '#8a8a9c');
    grad.addColorStop(1, '#4a4a5c');
  } else {
    grad.addColorStop(0, '#e8d8ff');
    grad.addColorStop(0.55, '#a86ee8');
    grad.addColorStop(1, '#5a2ea6');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, PORTAL_W / 2, PORTAL_H / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // rotating inner swirl (barely turns while locked)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * (locked ? 0.35 : 1.5));
  ctx.strokeStyle = locked ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, 12 + i * 7, i * 2.1, i * 2.1 + Math.PI * 0.9);
    ctx.stroke();
  }
  ctx.restore();

  // orbiting sparkles only when the portal is open
  if (!locked) {
    for (let i = 0; i < 5; i++) {
      const a = t * 2 + (i * Math.PI * 2) / 5;
      ctx.fillStyle = 'rgba(220, 190, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (PORTAL_W / 2 + 7),
              cy + Math.sin(a) * (PORTAL_H / 2 + 5), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // bobbing label above the portal
  const touching = rectsOverlap(Game.player.rect,
    { x: pt.x, y: pt.y, w: PORTAL_W, h: PORTAL_H });
  let label;
  let labelColor;
  if (locked) {
    label = touching ? 'NEED ' + coinsLeft + ' MORE!'
                     : 'COINS ' + Game.coinCount + '/' + Game.coins.length;
    labelColor = touching ? '#ffd23f' : '#d8d8e8';
  } else {
    label = Game.currentLevel === LEVELS.length - 1 ? 'FINISH' : 'NEXT LEVEL';
    labelColor = '#f3e6ff';
  }
  const bobY = Math.sin(t * 2.5) * 4;
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(30, 20, 60, 0.75)';
  ctx.fillStyle = labelColor;
  ctx.strokeText(label, cx, pt.y - 18 + bobY);
  ctx.fillText(label, cx, pt.y - 18 + bobY);
}

// The secret doorway above the blue coin. It is deliberately subtle:
// a shimmering slit of light that is easy to miss from the ground.
function drawSecretPortal() {
  if (!secretPortalUnlocked() || Game.secretCooldown > 0.75) return;
  const sp = Game.secretPortal;
  const cx = sp.x + sp.w / 2;
  const cy = sp.y + sp.h / 2;
  const t = Game.time;
  const pulse = 0.55 + Math.sin(t * 2.3) * 0.2;

  ctx.save();
  // soft golden glow
  ctx.shadowColor = 'rgba(255, 226, 122, 0.9)';
  ctx.shadowBlur = 24;
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, sp.w * 0.85);
  g.addColorStop(0, 'rgba(255, 248, 216, ' + pulse + ')');
  g.addColorStop(0.55, 'rgba(255, 210, 63, ' + pulse * 0.5 + ')');
  g.addColorStop(1, 'rgba(255, 200, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, cy, sp.w / 2, sp.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // thin vertical slit, like a crack in the air
  ctx.shadowBlur = 10;
  ctx.strokeStyle = 'rgba(255, 250, 225, ' + (0.6 + pulse * 0.3) + ')';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, sp.y + 4);
  ctx.lineTo(cx + Math.sin(t * 3) * 2, sp.y + sp.h - 4);
  ctx.stroke();
  ctx.restore();

  // two rising sparkles
  for (let i = 0; i < 2; i++) {
    const ph = (t * 0.7 + i * 0.5) % 1;
    ctx.fillStyle = 'rgba(255, 243, 176, ' + (1 - ph) + ')';
    ctx.beginPath();
    ctx.arc(cx + Math.sin(t * 2 + i * 3) * 10, sp.y + sp.h - ph * sp.h, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// THE BURROWER: the snake body behind Sir Nova, its head in front.
function drawSnakeBehind(ctx) {
  const s = Game.snake;
  if (!s) return;
  s.draw(ctx, Game.time);
  // save the stones where the snake hunts
  if (!s.dead) drawLabel('KILL THE SNAKE!', s.cx, s.y - s.h - 40, '#8fc45a');
}

function drawSnakeFront(ctx) {
  const s = Game.snake;
  if (!s) return;
  s.drawEat(ctx);
  drawSnakeSpits(ctx);
}

// Obsidian walls the boss calls down from the sky.
function drawHazards() {
  for (const hz of Game.hazards) {
    // warning shadow where the wall will land
    if (hz.state === 'falling') {
      ctx.fillStyle = 'rgba(20, 10, 40, 0.35)';
      ctx.beginPath();
      ctx.ellipse(hz.x + hz.w / 2, 628, hz.w * 0.8, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    if (hz.state === 'landed') ctx.globalAlpha = Math.max(0, hz.timer);
    ctx.fillStyle = '#3a2f52';
    ctx.strokeStyle = '#120b22';
    ctx.lineWidth = 3;
    beginRoundRect(hz.x, hz.y, hz.w, hz.h, 6);
    ctx.fill();
    ctx.stroke();
    // brick seams
    ctx.strokeStyle = 'rgba(90, 80, 120, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let by = hz.y + 30; by < hz.y + hz.h - 10; by += 30) {
      ctx.moveTo(hz.x + 4, by);
      ctx.lineTo(hz.x + hz.w - 4, by);
    }
    ctx.stroke();
    ctx.restore();
  }
}

// The blue coin that ends the boss level: sealed under a glowing
// dome until the Obsidian King is defeated.
function drawBlueCoin() {
  const bc = Game.blueCoin;
  if (!bc || bc.taken) return;

  // spinning blue coin
  const bob = Math.sin(Game.time * 3) * 4;
  const spin = Math.abs(Math.cos(Game.time * 3));
  ctx.save();
  ctx.translate(bc.x, bc.y + bob);
  ctx.scale(Math.max(0.2, spin), 1);
  ctx.shadowColor = 'rgba(90, 170, 255, 0.9)';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#4fa8ff';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1c5fb8';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#bfe0ff';
  ctx.stroke();
  ctx.restore();

  if (!bc.unlocked) {
    // magic dome while the Obsidian King still stands
    ctx.save();
    ctx.globalAlpha = 0.4 + Math.sin(Game.time * 4) * 0.1;
    ctx.fillStyle = '#a86ee8';
    ctx.beginPath();
    ctx.ellipse(bc.x, bc.y + 8, 34, 42, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = '#d9c2ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    drawLabel('DEFEAT THE KING!', bc.x, bc.y - 44, '#d9c2ff');
  } else {
    // free! sparkles + invitation
    for (let i = 0; i < 4; i++) {
      const a = Game.time * 2.4 + (i * Math.PI * 2) / 4;
      ctx.fillStyle = 'rgba(160, 210, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(bc.x + Math.cos(a) * 26, bc.y + Math.sin(a) * 26, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawLabel('TAKE THE COIN!', bc.x, bc.y - 44, '#bfe0ff');
  }
}

// small centered label with a dark outline (world space)
function drawLabel(text, x, y, color) {
  const bobY = y + Math.sin(Game.time * 2.5) * 3;
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(20, 15, 40, 0.8)';
  ctx.fillStyle = color;
  ctx.strokeText(text, x, bobY);
  ctx.fillText(text, x, bobY);
}

// The last coin: chained to the coil pole, dim and unreachable while
// THE BURROWER still lives.
function drawGuardedCoin(c) {
  const bob = Math.sin(Game.time * 3) * 4;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#8a7a4a';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#5a4a20';
  ctx.stroke();
  // chain link up to the pole
  ctx.strokeStyle = '#9aa3b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(0, -42);
  ctx.stroke();
  ctx.restore();
  drawLabel('KILL THE SNAKE!', c.x, c.y - 58, '#d9c2a0');
}

function drawCoins() {
  for (const c of Game.coins) {
    if (c.collected) continue;
    if (snakeGuardsCoin(c)) {
      drawGuardedCoin(c);
      continue;
    }
    const bob = Math.sin(Game.time * 3 + c.x * 0.05) * 4;
    const spin = Math.abs(Math.cos(Game.time * 3.2 + c.x * 0.03));

    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.scale(Math.max(0.15, spin), 1); // horizontal squash = spinning coin
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd23f';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#c98f1b';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#e8b52f';
    ctx.stroke();
    ctx.fillStyle = '#fff8d8';
    ctx.beginPath();
    ctx.arc(-3.5, -4, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles() {
  for (const pt of Game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------------- HUD (screen space) ----------------

function drawUI() {
  if (Game.state === 'menu') return; // keep the menu clean

  // hearts, top-left
  for (let i = 0; i < Game.player.maxHealth; i++) {
    drawHeart(30 + i * 42, 34, 15, i < Game.player.health);
  }

  // level banner, top-center
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(20, 40, 80, 0.8)';
  ctx.fillStyle = '#ffffff';
  const levelLabel = 'LEVEL ' + (Game.currentLevel + 1) + ' \u00B7 ' + LEVEL.name;
  ctx.strokeText(levelLabel, VIEW_W / 2, 34);
  ctx.fillText(levelLabel, VIEW_W / 2, 34);

  // THE BURROWER's health bar, under the level banner
  if (Game.snake && !Game.snake.dead) {
    const s = Game.snake;
    const bw = 420;
    const bh = 20;
    const bx = VIEW_W / 2 - bw / 2;
    const by = 58;
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20, 25, 10, 0.85)';
    ctx.fillStyle = '#a8e06a';
    ctx.strokeText('THE BURROWER', VIEW_W / 2, by - 12);
    ctx.fillText('THE BURROWER', VIEW_W / 2, by - 12);
    ctx.fillStyle = 'rgba(15, 25, 10, 0.8)';
    beginRoundRect(bx, by, bw, bh, 10);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#24400f';
    ctx.stroke();
    const sfill = Math.max(0, s.hp / s.maxHp) * (bw - 8);
    if (sfill > 0) {
      const barGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      barGrad.addColorStop(0, '#8fc45a');
      barGrad.addColorStop(1, '#3f6a26');
      ctx.fillStyle = barGrad;
      beginRoundRect(bx + 4, by + 4, sfill, bh - 8, 6);
      ctx.fill();
    }
  }

  // boss health bar, under the level banner
  if (Game.boss && !Game.boss.dead) {
    const b = Game.boss;
    const bw = 420;
    const bh = 20;
    const bx = VIEW_W / 2 - bw / 2;
    const by = 58;
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20, 15, 40, 0.85)';
    ctx.fillStyle = '#ffd23f';
    ctx.strokeText('THE OBSIDIAN KING', VIEW_W / 2, by - 12);
    ctx.fillText('THE OBSIDIAN KING', VIEW_W / 2, by - 12);
    ctx.fillStyle = 'rgba(10, 15, 35, 0.8)';
    beginRoundRect(bx, by, bw, bh, 10);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#120b22';
    ctx.stroke();
    const fill = Math.max(0, b.hp / b.maxHp) * (bw - 8);
    if (fill > 0) {
      const barGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      barGrad.addColorStop(0, '#ff4d5e');
      barGrad.addColorStop(1, '#a32633');
      ctx.fillStyle = barGrad;
      beginRoundRect(bx + 4, by + 4, fill, bh - 8, 6);
      ctx.fill();
    }
  }

  // coin counter, top-right (shows progress towards opening the portal)
  drawCoinIcon(VIEW_W - 118, 34);
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(20, 40, 80, 0.8)';
  ctx.fillStyle = Game.coinCount >= Game.coins.length ? '#bfe08f' : '#ffffff';
  const label = '\u00D7 ' + Game.coinCount + ' / ' + Game.coins.length;
  ctx.strokeText(label, VIEW_W - 96, 35);
  ctx.fillText(label, VIEW_W - 96, 35);

  // wallet: coins saved for skins (spent in the shop)
  drawCoinIcon(VIEW_W - 118, 64);
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(20, 40, 80, 0.8)';
  ctx.fillStyle = '#ffe27a';
  const walletLabel = 'BANK ' + Profile.coins;
  ctx.strokeText(walletLabel, VIEW_W - 96, 65);
  ctx.fillText(walletLabel, VIEW_W - 96, 65);

  // bolt ammo (boss level): a glowing capsule + count under the coins
  if (Game.ammo !== null) {
    const ax = VIEW_W - 118;
    const ay = 78;
    ctx.save();
    ctx.shadowColor = 'rgba(90, 190, 255, 0.8)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#59c2ff';
    beginRoundRect(ax - 6, ay - 5, 24, 10, 5);
    ctx.fill();
    ctx.restore();
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(20, 40, 80, 0.8)';
    ctx.fillStyle = Math.floor(Game.ammo) === 0 ? '#ff9d9d' : '#ffffff';
    const ammoLabel = '\u00D7 ' + Math.floor(Game.ammo);
    ctx.strokeText(ammoLabel, ax + 26, ay);
    ctx.fillText(ammoLabel, ax + 26, ay);
  }
}

function drawHeart(x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 0.35 * s);
  ctx.bezierCurveTo(1.1 * s, -0.55 * s, 0.45 * s, -1.05 * s, 0, -0.45 * s);
  ctx.bezierCurveTo(-0.45 * s, -1.05 * s, -1.1 * s, -0.55 * s, 0, 0.35 * s);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ff4d5e';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#a32633';
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(-0.3 * s, -0.55 * s, 0.13 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(10, 25, 60, 0.35)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#9fb4d8';
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoinIcon(x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd23f';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c98f1b';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e8b52f';
  ctx.stroke();
}

// ---------------- decoration update (always running) ----------------

function driftClouds(dt) {
  for (const c of LEVEL.clouds) {
    c.x += 9 * dt;
    if (c.x > LEVEL.WORLD_WIDTH * 0.94) c.x = -250;
  }
}

// ---------------- main loop ----------------

let lastTime = performance.now();

function loop(now) {
  // clamp dt so switching tabs never causes a huge physics jump
  const dt = Math.min((now - lastTime) / 1000, 1 / 30);
  lastTime = now;
  Game.time += dt;

  // keyboard shortcuts: Enter starts from the menu, R restarts the
  // current level, M returns to the main menu, P toggles the music
  if (Game.state === 'menu' && Input.justPressed('confirm')) startGame();
  if (Game.state !== 'menu' && Input.justPressed('restart')) retryLevel();
  if (Game.state !== 'menu' && Input.justPressed('menu')) toMenu();
  if (Input.justPressed('music')) toggleMusic();

  if (Game.state === 'playing') {
    update(dt);
  } else {
    // the world freezes on menus, but decoration and particles keep moving
    driftClouds(dt);
    updateParticles(dt);
  }

  render();
  updateTouchControls();
  Input.endFrame();
  requestAnimationFrame(loop);
}

// ---------------- music toggle (P key + on-screen button) ----------------

function toggleMusic() {
  Music.toggle();
  const btn = document.getElementById('btn-music');
  const on = Music.isOn();
  btn.textContent = on ? '\u{1F50A}' : '\u{1F507}';
  btn.classList.toggle('off', !on);
}

// ---------------- skin shop ----------------

// Draw a small Sir Nova portrait with a given skin for the shop cards.
function drawSkinPreview(canvasEl, skin) {
  const c = canvasEl.getContext('2d');
  const W = canvasEl.width;
  const H = canvasEl.height;
  c.clearRect(0, 0, W, H);

  // soft glow behind the knight
  const glow = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W * 0.55);
  glow.addColorStop(0, skin.armorTop + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);

  // Body coordinates span roughly x -18..+30, y -22..+54
  c.save();
  c.translate(W / 2, H / 2 + 6);
  const s = Math.min(W / 64, H / 88);
  c.scale(s, s);

  // legs
  c.fillStyle = skin.arms;
  c.strokeStyle = skin.outline;
  c.lineWidth = 2;
  beginRoundRectC(c, -13, 43, 10, 11, 3); c.fill(); c.stroke();
  beginRoundRectC(c, 3, 43, 10, 11, 3); c.fill(); c.stroke();

  // torso
  const armor = c.createLinearGradient(0, 18, 0, 45);
  armor.addColorStop(0, skin.armorTop);
  armor.addColorStop(1, skin.armorBottom);
  c.fillStyle = armor;
  c.strokeStyle = skin.outline;
  c.lineWidth = 3;
  beginRoundRectC(c, -16, 18, 32, 27, 9); c.fill(); c.stroke();

  // belt + emblem
  c.fillStyle = skin.belt;
  c.fillRect(-14, 38, 28, 5);
  c.fillStyle = skin.emblem;
  c.beginPath();
  c.moveTo(0, 26); c.lineTo(5, 31); c.lineTo(0, 36); c.lineTo(-5, 31);
  c.closePath(); c.fill();

  // arm + muzzle
  c.fillStyle = skin.arms;
  c.strokeStyle = skin.outline;
  c.lineWidth = 2;
  beginRoundRectC(c, 10, 27, 15, 8, 3); c.fill(); c.stroke();
  c.fillStyle = skin.muzzle;
  c.beginPath(); c.arc(26, 31, 4.5, 0, Math.PI * 2); c.fill();

  // helmet
  c.fillStyle = skin.helmet;
  c.strokeStyle = skin.outline;
  c.lineWidth = 3;
  c.beginPath(); c.arc(0, 11, 13, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = skin.visor;
  beginRoundRectC(c, -11, 7, 22, 10, 5); c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(-4.5, 12, 2.6, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(4.5, 12, 2.6, 0, Math.PI * 2); c.fill();

  // plume
  c.fillStyle = skin.plume;
  c.strokeStyle = skin.plumeEdge;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(6, -8); c.quadraticCurveTo(-14, -10, -16, 4); c.lineTo(-4, 0);
  c.closePath(); c.fill(); c.stroke();

  c.restore();
}

// roundRect on an arbitrary context (the shared helper draws on the game ctx)
function beginRoundRectC(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

// ============================================================
// THE SHOP HAS TWO PAGES
//   page 0 - KNIGHTS: the armour skins for Sir Nova
//   page 1 - WEAPONS: the weapon skins, each a different shape with
//            its own damage / fire rate
// Hidden entries (the secret crown and its sceptre) are never listed.
// ============================================================

const Shop = {
  page: 0,
  pages: 2,
};

// Draw a single weapon, big, centred, for its shop card.
function drawWeaponPreview(canvasEl, wep) {
  const c = canvasEl.getContext('2d');
  const W = canvasEl.width;
  const H = canvasEl.height;
  c.clearRect(0, 0, W, H);

  // tinted glow behind it
  const glow = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W * 0.6);
  glow.addColorStop(0, 'rgba(' + wep.glow + ', 0.30)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);

  c.save();
  c.translate(W * 0.16, H / 2);
  // scale so a 60-unit-long weapon fills most of the card
  const s = (W * 0.94) / 82;
  c.scale(s, s);
  c.rotate(-0.55); // the same jaunty angle it is held at
  drawWeaponShape(c, wep, 0.4, 0);
  c.restore();
}

// Build the cards once for both pages.
function buildShop() {
  buildSkinPage();
  buildWeaponPage();
  refreshShop();
}

function buildSkinPage() {
  const grid = document.getElementById('skin-grid');
  grid.innerHTML = '';
  for (const sk of SKINS) {
    if (sk.hidden) continue;
    const card = document.createElement('div');
    card.className = 'skin-card';
    card.dataset.skin = sk.id;

    const cv = document.createElement('canvas');
    cv.width = 160;
    cv.height = 160;
    cv.className = 'skin-preview';
    drawSkinPreview(cv, sk);

    const name = document.createElement('div');
    name.className = 'skin-name';
    name.textContent = sk.name;

    const price = document.createElement('div');
    price.className = 'skin-price';

    // what this skin does for you
    const perk = document.createElement('div');
    perk.className = 'skin-perk';
    perk.textContent = sk.perk || '';

    const action = document.createElement('button');
    action.className = 'menu-button skin-action';
    action.addEventListener('click', () => onSkinAction(sk.id));

    card.append(cv, name, perk, price, action);
    grid.appendChild(card);
  }
}

function buildWeaponPage() {
  const grid = document.getElementById('weapon-grid');
  if (!grid) return;
  grid.innerHTML = '';
  for (const wep of WEAPONS) {
    if (wep.hidden) continue;
    const card = document.createElement('div');
    card.className = 'skin-card weapon-card';
    card.dataset.weapon = wep.id;

    const cv = document.createElement('canvas');
    cv.width = 160;
    cv.height = 120;
    cv.className = 'skin-preview weapon-preview';
    drawWeaponPreview(cv, wep);

    const name = document.createElement('div');
    name.className = 'skin-name';
    name.textContent = wep.name;

    // the stat line: damage, fire rate, and who it comes with
    const stats = document.createElement('div');
    stats.className = 'weapon-stats';
    const dps = (wep.damage / wep.cooldown).toFixed(1);
    stats.innerHTML =
      '<span class="ws-dmg">DMG ' + wep.damage + '</span>' +
      '<span class="ws-rate">RATE ' + (wep.cooldown).toFixed(2) + 's</span>' +
      '<span class="ws-dps">DPS ' + dps + '</span>';

    const perk = document.createElement('div');
    perk.className = 'skin-perk';
    perk.textContent = wep.perk || '';

    const price = document.createElement('div');
    price.className = 'skin-price';

    const action = document.createElement('button');
    action.className = 'menu-button skin-action';
    action.addEventListener('click', () => onWeaponAction(wep.id));

    card.append(cv, name, stats, perk, price, action);
    grid.appendChild(card);
  }
}

// Show the page label + which cards are visible.
function showShopPage(page) {
  Shop.page = ((page % Shop.pages) + Shop.pages) % Shop.pages;
  const skins = document.getElementById('skin-grid');
  const weapons = document.getElementById('weapon-grid');
  const label = document.getElementById('shop-page-label');
  const hint = document.getElementById('shop-hint');
  const prev = document.getElementById('btn-page-prev');
  const next = document.getElementById('btn-page-next');

  if (skins) skins.classList.toggle('hidden', Shop.page !== 0);
  if (weapons) weapons.classList.toggle('hidden', Shop.page !== 1);
  if (label) {
    label.textContent = Shop.page === 0
      ? '1 / 2 \u00B7 KNIGHTS'
      : '2 / 2 \u00B7 WEAPONS';
  }
  if (hint) {
    hint.textContent = Shop.page === 0
      ? 'Skins change how Sir Nova looks and what powers he has.'
      : 'Weapons change the shape of your shots. Big weapons hit hard but fire slowly.';
  }
  if (prev) prev.disabled = false;
  if (next) next.disabled = false;
  const tab = document.getElementById('btn-page-weapons');
  if (tab) tab.textContent = Shop.page === 0 ? 'WEAPONS \u25B6' : '\u25C0 KNIGHTS';
  // jump the scrolling sheet back to the top when switching pages
  const sheet = document.getElementById('shop-scroll');
  if (sheet) sheet.scrollTop = 0;
  refreshShop();
  updateShopScrollButtons();
}

// Show / hide the phone scroll arrows based on how much is scrolled.
function updateShopScrollButtons() {
  const sheet = document.getElementById('shop-scroll');
  const up = document.getElementById('btn-scroll-up');
  const down = document.getElementById('btn-scroll-down');
  if (!sheet) return;
  const canScroll = sheet.scrollHeight - sheet.clientHeight > 4;
  if (!canScroll) {
    if (up) up.classList.add('hidden');
    if (down) down.classList.add('hidden');
    return;
  }
  if (up) up.classList.toggle('hidden', sheet.scrollTop <= 4);
  if (down) {
    const atBottom = sheet.scrollTop + sheet.clientHeight >= sheet.scrollHeight - 4;
    down.classList.toggle('hidden', atBottom);
  }
}

// Move the sheet by roughly one card-row per tap.
function scrollShop(dir) {
  const sheet = document.getElementById('shop-scroll');
  if (!sheet) return;
  sheet.scrollBy({ top: dir * sheet.clientHeight * 0.75, behavior: 'smooth' });
}

// Update wallet, prices and buttons to match the profile.
function refreshShop() {
  const coinEl = document.getElementById('shop-coins');
  if (coinEl) coinEl.textContent = String(Profile.coins);
  refreshCoinHud();

  for (const card of document.querySelectorAll('.skin-card:not(.weapon-card)')) {
    const sk = skinById(card.dataset.skin);
    const owned = Profile.owns(sk.id);
    const equipped = Profile.skin === sk.id;
    const priceEl = card.querySelector('.skin-price');
    const btn = card.querySelector('.skin-action');

    card.classList.toggle('equipped', equipped);
    if (owned) {
      priceEl.className = 'skin-price owned';
      priceEl.textContent = equipped ? 'EQUIPPED' : 'OWNED';
    } else {
      priceEl.className = 'skin-price' + (Profile.coins < sk.price ? ' too-much' : '');
      priceEl.textContent = sk.price + ' COINS';
    }

    btn.classList.remove('secondary');
    if (equipped) {
      btn.textContent = 'EQUIPPED';
      btn.disabled = true;
    } else if (owned) {
      btn.textContent = 'WEAR';
      btn.disabled = false;
    } else if (Profile.coins >= sk.price) {
      btn.textContent = 'BUY';
      btn.disabled = false;
    } else {
      btn.textContent = 'NEED ' + (sk.price - Profile.coins) + ' MORE';
      btn.disabled = true;
      btn.classList.add('secondary');
    }
  }

  const heldWeapon = equippedWeapon().id;
  for (const card of document.querySelectorAll('.weapon-card')) {
    const wep = weaponById(card.dataset.weapon);
    const owned = Profile.ownsWeapon(wep.id);
    const equipped = heldWeapon === wep.id;
    const priceEl = card.querySelector('.skin-price');
    const btn = card.querySelector('.skin-action');
    const fromSkin = wep.forSkin ? skinById(wep.forSkin) : null;

    card.classList.toggle('equipped', equipped);
    if (owned) {
      priceEl.className = 'skin-price owned';
      if (fromSkin && !Profile.weapons.includes(wep.id)) {
        priceEl.textContent = 'COMES WITH ' + fromSkin.name;
      } else {
        priceEl.textContent = equipped ? 'EQUIPPED' : 'OWNED';
      }
    } else {
      priceEl.className = 'skin-price' + (Profile.coins < wep.price ? ' too-much' : '');
      if (fromSkin) {
        priceEl.textContent = 'BUY ' + fromSkin.name;
      } else {
        priceEl.textContent = wep.price + ' COINS';
      }
    }

    btn.classList.remove('secondary');
    if (equipped) {
      btn.textContent = 'EQUIPPED';
      btn.disabled = true;
    } else if (owned) {
      btn.textContent = 'HOLD';
      btn.disabled = false;
    } else if (fromSkin) {
      // only sold as part of its knight skin
      btn.textContent = 'SKIN ONLY';
      btn.disabled = true;
      btn.classList.add('secondary');
    } else if (Profile.coins >= wep.price) {
      btn.textContent = 'BUY';
      btn.disabled = false;
    } else {
      btn.textContent = 'NEED ' + (wep.price - Profile.coins) + ' MORE';
      btn.disabled = true;
      btn.classList.add('secondary');
    }
  }
}

function onSkinAction(id) {
  const sk = skinById(id);
  if (Profile.owns(sk.id)) {
    if (Profile.equip(sk.id)) {
      SFX.heal();
      applySkinNow();
    }
  } else if (Profile.buy(sk.id)) {
    SFX.unlock();
    applySkinNow();
  }
  refreshShop();
  refreshCoinHud();
}

function onWeaponAction(id) {
  const wep = weaponById(id);
  if (Profile.ownsWeapon(wep.id)) {
    if (Profile.equipWeapon(wep.id)) {
      SFX.heal();
      refreshCoinHud();
    }
  } else if (Profile.buyWeapon(wep.id)) {
    SFX.unlock();
    refreshCoinHud();
  }
  refreshShop();
}

// Equip immediately, even in the middle of a run.
function applySkinNow() {
  if (Game.player) Game.player.applySkin(Profile.equipped());
}

// Wipe the wallet and every unlocked skin + weapon, then start from
// Knight Blue with the starter staff.
function resetSkins() {
  Profile.reset();
  applySkinNow();
  refreshShop();
  refreshCoinHud();
  SFX.hurt();
  const confirmEl = document.getElementById('reset-confirm');
  if (confirmEl) confirmEl.classList.add('hidden');
}

// Small "bank" line under the level select on the main menu.
function refreshCoinHud() {
  const el = document.getElementById('menu-wallet');
  if (el) el.textContent = String(Profile.coins);
}

// Read the money code box on the main menu and redeem it.
function redeemCodeFromBox() {
  const input = document.getElementById('code-input');
  const status = document.getElementById('code-status');
  if (!input) return;
  const code = input.value.trim();
  if (!code) {
    if (status) { status.className = 'code-status bad'; status.textContent = 'TYPE A CODE FIRST'; }
    return;
  }
  if (Profile.codes.includes(code)) {
    if (status) { status.className = 'code-status bad'; status.textContent = 'THAT CODE IS ALREADY USED'; }
    return;
  }
  const gained = Profile.redeemCode(code);
  if (gained === null) {
    if (status) { status.className = 'code-status bad'; status.textContent = 'WRONG CODE'; }
    input.value = '';
    return;
  }
  input.value = '';
  if (status) { status.className = 'code-status ok'; status.textContent = '+' + gained + ' COINS!'; }
  SFX.unlock();
  refreshCoinHud();
  refreshShop();
}

// ---------------- touch / phone controls ----------------

// Round on-screen buttons are wired once; the move pad is bound in
// Input. The whole strip is only visible while actually playing and
// only on touch-capable devices.
const TouchUI = {
  isTouch: false,
  _seenTouch: false,
};

function updateTouchControls() {
  const el = document.getElementById('touch-controls');
  if (!el) return;
  el.classList.toggle('hidden', !(TouchUI.isTouch && Game.state === 'playing'));

  // keep the knob in sync with the current direction
  const pad = document.getElementById('touch-pad');
  if (pad) pad.dataset.dir = String(Input.padDir());
}

function initTouchControls() {
  TouchUI.isTouch = ('ontouchstart' in window) ||
    (navigator.maxTouchPoints > 0) ||
    window.matchMedia('(pointer: coarse)').matches;

  Input.bindPad(document.getElementById('touch-pad'));

  // A press/release pairs with pointer events so multi-touch (holding
  // jump while also holding shoot) works: each button owns its own id.
  const buttons = [
    { el: document.getElementById('touch-jump'), action: 'jump' },
    { el: document.getElementById('touch-shoot'), action: 'shoot' },
  ];
  for (const { el, action } of buttons) {
    const on = (e) => {
      e.preventDefault();
      Input.press(action);
      el.classList.add('pressed');
    };
    const off = () => {
      Input.release(action);
      el.classList.remove('pressed');
    };
    el.addEventListener('touchstart', on, { passive: false });
    el.addEventListener('touchend', off);
    el.addEventListener('touchcancel', off);
    // mouse fallback for devtools emulation / hybrid laptops
    el.addEventListener('mousedown', on);
    el.addEventListener('mouseup', off);
    el.addEventListener('mouseleave', off);
  }

  // first real touch anywhere = a touch device (also unlocks audio)
  document.addEventListener('touchstart', () => {
    if (TouchUI._seenTouch) return;
    TouchUI._seenTouch = true;
    TouchUI.isTouch = true;
    updateTouchControls();
  }, { passive: true });
}

// ---------------- init ----------------

function init() {
  Profile.load();
  buildShop();
  Input.init(canvas);
  initTouchControls();
  Music.init();

  // keep asking for the background music until the browser allows it
  // (it opens up after the first user gesture); the same gesture
  // unlocks the Web Audio context used by the sound effects
  const startAudio = () => { Music.play(); SFX._ensure(); };
  document.addEventListener('click', startAudio);
  document.addEventListener('keydown', startAudio);
  document.getElementById('btn-music').addEventListener('click', toggleMusic);

  document.getElementById('btn-play').addEventListener('click', startGame);
  document.getElementById('btn-shop').addEventListener('click', () => {
    showScreen('shop');
    showShopPage(0);
  });
  document.getElementById('btn-shop-back').addEventListener('click', () => showScreen('menu'));
  // flip between the knight page and the weapon page
  document.getElementById('btn-page-prev').addEventListener('click', () => {
    showShopPage(Shop.page - 1);
  });
  document.getElementById('btn-page-next').addEventListener('click', () => {
    showShopPage(Shop.page + 1);
  });
  document.getElementById('btn-page-weapons').addEventListener('click', () => {
    showShopPage(Shop.page === 0 ? 1 : 0);
  });

  // scrolling the shop with the mouse wheel / on a phone: keep the
  // up/down arrows in sync with what is visible
  const shopSheet = document.getElementById('shop-scroll');
  if (shopSheet) shopSheet.addEventListener('scroll', updateShopScrollButtons, { passive: true });
  document.getElementById('btn-scroll-up').addEventListener('click', () => scrollShop(-1));
  document.getElementById('btn-scroll-down').addEventListener('click', () => scrollShop(1));
  window.addEventListener('resize', updateShopScrollButtons);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', updateShopScrollButtons);
  }

  // secret chamber: take the crown or step back into the level
  document.getElementById('btn-crown-take').addEventListener('click', takeCrown);
  document.getElementById('btn-crown-leave').addEventListener('click', leaveSecretChamber);

  // money code box on the main menu
  const codeInput = document.getElementById('code-input');
  const codeBtn = document.getElementById('btn-code');
  if (codeBtn) codeBtn.addEventListener('click', redeemCodeFromBox);
  if (codeInput) {
    codeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') redeemCodeFromBox();
    });
  }

  // reset asks once before wiping anything
  const confirmEl = document.getElementById('reset-confirm');
  document.getElementById('btn-reset').addEventListener('click', () => {
    confirmEl.classList.toggle('hidden');
  });
  document.getElementById('btn-reset-no').addEventListener('click', () => {
    confirmEl.classList.add('hidden');
  });
  document.getElementById('btn-reset-yes').addEventListener('click', resetSkins);
  document.getElementById('btn-howto').addEventListener('click', () => showScreen('howto'));
  document.getElementById('btn-back').addEventListener('click', () => showScreen('menu'));
  document.getElementById('btn-restart').addEventListener('click', retryLevel);
  document.getElementById('btn-menu').addEventListener('click', toMenu);
  document.getElementById('btn-again').addEventListener('click', startGame);
  document.getElementById('btn-menu2').addEventListener('click', toMenu);

  // build one menu button per level (stays in sync with LEVELS)
  const levelButtons = document.getElementById('level-buttons');
  LEVELS.forEach((lvl, i) => {
    const b = document.createElement('button');
    b.className = 'menu-button level-button';
    b.textContent = (i + 1) + ' \u00B7 ' + lvl.name;
    b.title = 'Play level ' + (i + 1);
    b.addEventListener('click', () => startLevel(i));
    levelButtons.appendChild(b);
  });

  resetLevel(); // builds the world shown behind the menu
  showScreen('menu');
  refreshCoinHud();
  updateTouchControls();

  requestAnimationFrame((t) => {
    lastTime = t;
    requestAnimationFrame(loop);
  });
}

init();
