// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - player.js
// Sir Nova: movement, jumping, platform collision, health and
// the placeholder cartoon-knight drawing.
// ============================================================

class Player {
  constructor(spawn) {
    this.w = 40;
    this.h = 54;
    this.spawnX = spawn.x;
    this.spawnY = spawn.y;
    this.skin = SKINS[0]; // set from the shop (defaults to knight blue)
    this.reset();
  }

  reset() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;      // 1 = right, -1 = left
    this.onGround = false;
    this.state = 'idle';  // 'idle' | 'run' | 'jump'
    this.animTime = 0;

    // movement tuning
    this.speed = 340;
    this.gravity = 2000;
    this.jumpVelocity = 780;
    this.maxFall = 1100;

    // combat / status
    this.maxHealth = (this.skin && this.skin.maxHearts) || 3;
    this.health = this.maxHealth;
    this.invuln = 0;        // seconds of invulnerability after a hit
    this.shootCooldown = 0; // seconds until the next bolt may fire
    this.shootFlash = 0;    // muzzle flash timer
    this.coyote = 0;        // grace time to jump after walking off a ledge
    this.jumpBuffer = 0;    // remembers a jump pressed just before landing
    this.airJumps = 0;      // mid-air jumps used since leaving the ground
    this.airJumpActive = false; // true while rising from a mid-air jump
  }

  get rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
  get centerX() { return this.x + this.w / 2; }
  get centerY() { return this.y + this.h / 2; }

  // Equip a skin and resize the heart bar to match it (the PINK ROSE
  // and the CROWN grant 6 hearts instead of 3).
  applySkin(skin) {
    const prevMax = this.maxHealth || 3;
    this.skin = skin || SKINS[0];
    const newMax = this.skin.maxHearts || 3;
    if (newMax !== prevMax) {
      // keep the same "damage taken" and grant any extra hearts as full
      const missing = Math.max(0, prevMax - this.health);
      this.maxHealth = newMax;
      this.health = Math.max(1, newMax - missing);
    }
    this.maxHealth = newMax;
    if (this.health > this.maxHealth) this.health = this.maxHealth;
  }

  respawn() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.invuln = 1.2;
    this.airJumps = 0;
    this.airJumpActive = false;
  }

  update(dt, input, platforms) {
    this.animTime += dt;

    // --- horizontal movement (smoothed towards the target speed)
    const move = (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);
    const targetVx = move * this.speed;
    this.vx += (targetVx - this.vx) * Math.min(1, dt * 14);
    if (move !== 0) this.facing = move;

    // --- jumping (coyote time + input buffering = forgiving controls)
    // The GOLDEN KING skin unlocks a second, mid-air jump.
    this.coyote = this.onGround ? 0.1 : Math.max(0, this.coyote - dt);
    const canDoubleJump = !!(this.skin && this.skin.doubleJump);
    if (this.onGround) {
      this.airJumps = 0;
      this.airJumpActive = false;
    }

    if (input.justPressed('jump')) this.jumpBuffer = 0.12;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      // ground (or ledge) jump
      this.vy = -this.jumpVelocity;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.onGround = false;
      this.airJumpActive = false;
    } else if (this.jumpBuffer > 0 && canDoubleJump && this.airJumps < 1) {
      // mid-air jump: one extra kick of sparkle
      this.airJumps += 1;
      this.airJumpActive = true;
      this.vy = -this.jumpVelocity * 0.92;
      this.jumpBuffer = 0;
      if (typeof spawnBurst === 'function') {
        spawnBurst(this.centerX, this.y + this.h, '#ffe27a', 8, 140);
      }
    }
    // Releasing jump early cuts the jump short (variable jump height).
    // The mid-air jump keeps its full height on purpose: it is usually a
    // quick tap, and clipping it made the double jump feel broken.
    if (!input.isDown('jump') && this.vy < -260 && !this.airJumpActive) this.vy = -260;
    if (this.vy >= 0) this.airJumpActive = false;

    // --- gravity
    this.vy = Math.min(this.vy + this.gravity * dt, this.maxFall);

    // --- move & collide in substeps so a fast fall can never tunnel
    //     through a thin platform (max ~18px of movement per substep)
    this.onGround = false;
    this.groundPlatform = null;
    const steps = Math.max(1, Math.ceil(Math.abs(this.vy * dt) / 18));
    const sdt = dt / steps;
    for (let i = 0; i < steps; i++) this._moveAndCollide(sdt, platforms);

    // --- level boundaries
    if (this.x < 0) { this.x = 0; this.vx = Math.max(0, this.vx); }
    if (this.x + this.w > LEVEL.WORLD_WIDTH) {
      this.x = LEVEL.WORLD_WIDTH - this.w;
      this.vx = Math.min(0, this.vx);
    }

    // --- timers & visual state
    this.invuln = Math.max(0, this.invuln - dt);
    this.shootCooldown = Math.max(0, this.shootCooldown - dt);
    this.shootFlash = Math.max(0, this.shootFlash - dt);
    this.state = !this.onGround ? 'jump' : (Math.abs(this.vx) > 30 ? 'run' : 'idle');
  }

  // Move on one axis, then push out of any solid platform we ended up inside.
  _moveAndCollide(dt, platforms) {
    // horizontal
    this.x += this.vx * dt;
    for (const p of platforms) {
      if (!platformSolid(p)) continue;
      for (const box of this._collisionBoxes(p)) {
        if (!rectsOverlap(this.rect, box)) continue;
        if (this.vx > 0) this.x = box.x - this.w;
        else if (this.vx < 0) this.x = box.x + box.w;
        this.vx = 0;
      }
    }
    // vertical
    this.y += this.vy * dt;
    for (const p of platforms) {
      if (!platformSolid(p)) continue;
      for (const box of this._collisionBoxes(p)) {
        if (!rectsOverlap(this.rect, box)) continue;
        if (this.vy > 0) {           // landed on top
          this.y = box.y - this.h;
          this.vy = 0;
          this.onGround = true;
          this.groundPlatform = p;
          if (p.type === 'crumble' || p.type === 'cracked') p.touched = true;
        } else if (this.vy < 0) {    // bumped the underside
          this.y = box.y + box.h;
          this.vy = 0;
        }
      }
    }
  }

  // A platform is normally one box, but a floor with a hole torn through
  // it (the Burrower's doing) is split around the gap.
  _collisionBoxes(p) {
    if (typeof floorCollisionRects === 'function' && p.gap) {
      return floorCollisionRects(p);
    }
    return [p.rect];
  }

  draw(ctx) {
    ctx.save();
    // blink while invulnerable after taking damage
    if (this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0) {
      ctx.globalAlpha = 0.35;
    }

    ctx.translate(this.centerX, this.y); // origin: top-center of the body box
    ctx.scale(this.facing, 1);           // the art below faces right

    const t = this.animTime;
    const bob = this.state === 'idle' ? Math.sin(t * 3) * 1.5 : 0;
    const swing = this.state === 'run' ? Math.sin(t * 15) * 6 : 0;
    const jumping = this.state === 'jump';

    // the equipped skin paints every body part (see SKINS in skins.js)
    const sk = this.skin || SKINS[0];

    // legs
    ctx.fillStyle = sk.arms;
    ctx.strokeStyle = sk.outline;
    ctx.lineWidth = 2;
    if (jumping) {
      beginRoundRect(-14, 43, 10, 9, 3); ctx.fill(); ctx.stroke();
      beginRoundRect(4, 45, 10, 9, 3); ctx.fill(); ctx.stroke();
    } else {
      beginRoundRect(-13 + swing, 43, 10, 11, 3); ctx.fill(); ctx.stroke();
      beginRoundRect(3 - swing, 43, 10, 11, 3); ctx.fill(); ctx.stroke();
    }

    // torso armor
    const armor = ctx.createLinearGradient(0, 18 + bob, 0, 45 + bob);
    armor.addColorStop(0, sk.armorTop);
    armor.addColorStop(1, sk.armorBottom);
    ctx.fillStyle = armor;
    ctx.strokeStyle = sk.outline;
    ctx.lineWidth = 3;
    beginRoundRect(-16, 18 + bob, 32, 27, 9);
    ctx.fill();
    ctx.stroke();

    // belt
    ctx.fillStyle = sk.belt;
    ctx.fillRect(-14, 38 + bob, 28, 5);

    // chest emblem
    ctx.fillStyle = sk.emblem;
    ctx.beginPath();
    ctx.moveTo(0, 26 + bob);
    ctx.lineTo(5, 31 + bob);
    ctx.lineTo(0, 36 + bob);
    ctx.lineTo(-5, 31 + bob);
    ctx.closePath();
    ctx.fill();

    // shoulder pauldron on the staff arm
    ctx.fillStyle = sk.arms;
    ctx.strokeStyle = sk.outline;
    ctx.lineWidth = 2;
    beginRoundRect(9, 25 + bob, 16, 9, 4); ctx.fill(); ctx.stroke();

    // ---- weapon skin (its own shape, not just its own colours) ----
    // It tilts forward while shooting/jumping and glows at the gem.
    const wep = (typeof equippedWeapon === 'function') ? equippedWeapon() : weaponForSkin(sk.id);
    ctx.save();
    ctx.translate(24, 30 + bob);
    const tilt = (this.state === 'jump' ? 0.5 : 0.2) + Math.sin(t * 4) * 0.03 +
      (this.shootFlash > 0 ? 0.2 : 0);
    ctx.rotate(-1.15 + tilt); // shaft runs along local +x
    drawWeaponShape(ctx, wep, t, this.shootFlash);
    ctx.restore();

    // front hand gripping the staff
    ctx.fillStyle = sk.arms;
    ctx.strokeStyle = sk.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(23, 31 + bob, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // helmet
    ctx.fillStyle = sk.helmet;
    ctx.strokeStyle = sk.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 11 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // visor slit
    ctx.fillStyle = sk.visor;
    beginRoundRect(-11, 7 + bob, 22, 10, 5);
    ctx.fill();

    // eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4.5, 12 + bob, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(4.5, 12 + bob, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // plume
    ctx.fillStyle = sk.plume;
    ctx.strokeStyle = sk.plumeEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, -8 + bob);
    ctx.quadraticCurveTo(-14, -10 + bob, -16, 4 + bob);
    ctx.lineTo(-4, 0 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

// ============================================================
// WEAPONS: every weapon skin is a different SHAPE, not just a
// different colour. All shapes are drawn in local space where the
// handle sits near x = -8 and the shaft runs along +x, so they line
// up with the hand and with the bolt spawn point.
// ============================================================

function weaponWoodGradient(ctx, from, to, wep) {
  const g = ctx.createLinearGradient(from, 0, to, 0);
  g.addColorStop(0, wep.woodEdge);
  g.addColorStop(0.5, wep.wood);
  g.addColorStop(1, wep.woodEdge);
  return g;
}

// A rounded rectangle outline on the local weapon context.
function beginRoundRectC(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

// A glowing gem / mote at (x, y).
function drawWeaponGem(ctx, wep, x, y, r, t, flash) {
  const pulse = 1 + Math.sin(t * 6) * 0.12 + (flash > 0 ? 0.5 : 0);
  ctx.save();
  ctx.shadowColor = 'rgba(' + wep.glow + ', 0.95)';
  ctx.shadowBlur = 14 + (flash > 0 ? 10 : 0);
  ctx.fillStyle = wep.gem;
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, Math.max(1.2, r * 0.3), 0, Math.PI * 2);
  ctx.fill();
}

// The flash where the bolt leaves the weapon.
function drawWeaponMuzzle(ctx, wep, x, y, r, flash) {
  if (!(flash > 0)) return;
  ctx.save();
  ctx.shadowColor = 'rgba(' + wep.glow + ', 1)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = wep.boltHead;
  ctx.beginPath();
  ctx.arc(x, y, r * (flash / 0.09), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWeaponShape(ctx, wep, t, flash) {
  ctx.lineCap = 'round';
  const shape = wep.shape || 'staff';
  const fn = WEAPON_SHAPES[shape] || WEAPON_SHAPES.staff;
  fn(ctx, wep, t, flash);
}

const WEAPON_SHAPES = {
  // Tall staff: long shaft, metal rings, three prongs, a gem between them.
  staff(ctx, wep, t, flash) {
    ctx.strokeStyle = weaponWoodGradient(ctx, 0, 50, wep);
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(50, 0); ctx.stroke();

    ctx.strokeStyle = wep.metal;
    ctx.lineWidth = 2.5;
    for (const rx of [4, 16, 34]) {
      ctx.beginPath(); ctx.moveTo(rx, -3.6); ctx.lineTo(rx, 3.6); ctx.stroke();
    }

    ctx.fillStyle = wep.metal;
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(46, -6); ctx.lineTo(58, -12); ctx.lineTo(54, -2); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(46, 6); ctx.lineTo(58, 12); ctx.lineTo(54, 2); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(48, 0); ctx.lineTo(62, 0); ctx.lineTo(54, -4); ctx.closePath();
    ctx.fill(); ctx.stroke();

    drawWeaponGem(ctx, wep, 50, 0, 5, t, flash);
    drawWeaponMuzzle(ctx, wep, 62, 0, 7, flash);
  },

  // Short chunky mace: thick handle, banded grip, heavy flanged head.
  scepter(ctx, wep, t, flash) {
    ctx.strokeStyle = weaponWoodGradient(ctx, -8, 40, wep);
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(38, 0); ctx.stroke();

    // grip bands
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 3;
    for (const rx of [-2, 6]) {
      ctx.beginPath(); ctx.moveTo(rx, -4.5); ctx.lineTo(rx, 4.5); ctx.stroke();
    }

    // head: a fat flanged block
    ctx.fillStyle = wep.metal;
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 2;
    beginRoundRectC(ctx, 34, -8, 16, 16, 4); ctx.fill(); ctx.stroke();
    // flanges
    for (const ay of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(36, ay * 7); ctx.lineTo(30, ay * 14); ctx.lineTo(42, ay * 9);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    drawWeaponGem(ctx, wep, 42, 0, 4.2, t, flash);
    drawWeaponMuzzle(ctx, wep, 52, 0, 6, flash);
  },

  // Tiny twig with a floating mote. Short and light.
  wisp(ctx, wep, t, flash) {
    ctx.strokeStyle = weaponWoodGradient(ctx, -8, 26, wep);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(8, -2, 22, 1);
    ctx.stroke();

    // two little leaves
    ctx.fillStyle = wep.metal;
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(10, -1.5); ctx.quadraticCurveTo(14, -9, 19, -3); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, 1.5); ctx.quadraticCurveTo(17, 8, 21, 3); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // mote floating past the tip
    const fx = 28 + Math.sin(t * 5) * 1.5;
    drawWeaponGem(ctx, wep, fx, Math.cos(t * 4) * 1.5, 3.6, t, flash);
    drawWeaponMuzzle(ctx, wep, 34, 0, 5, flash);
  },

  // Long dark rod ending in a floating orb.
  orb(ctx, wep, t, flash) {
    ctx.strokeStyle = weaponWoodGradient(ctx, -8, 46, wep);
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(46, 0); ctx.stroke();

    // claws holding the orb
    ctx.strokeStyle = wep.metal;
    ctx.lineWidth = 2.5;
    for (const ay of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(42, 0);
      ctx.quadraticCurveTo(50, ay * 10, 58, ay * 6);
      ctx.stroke();
    }

    // dark orb shell with a bright core
    ctx.fillStyle = wep.woodEdge;
    ctx.beginPath(); ctx.arc(52, 0, 7.5, 0, Math.PI * 2); ctx.fill();
    drawWeaponGem(ctx, wep, 52, 0, 5, t, flash);
    drawWeaponMuzzle(ctx, wep, 62, 0, 7, flash);
  },

  // Magic sword: grip, crossguard, long bright blade.
  blade(ctx, wep, t, flash) {
    // blade
    const bladeGrad = ctx.createLinearGradient(0, -3, 0, 3);
    bladeGrad.addColorStop(0, '#ffffff');
    bladeGrad.addColorStop(0.5, wep.metal);
    bladeGrad.addColorStop(1, wep.metalEdge);
    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(16, -4);
    ctx.lineTo(50, -3.5);
    ctx.lineTo(60, 0);
    ctx.lineTo(50, 3.5);
    ctx.lineTo(16, 4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // fuller glowing line down the blade
    ctx.strokeStyle = 'rgba(' + wep.glow + ', 0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(54, 0); ctx.stroke();

    // crossguard + grip + pommel
    ctx.strokeStyle = weaponWoodGradient(ctx, -10, 14, wep);
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(14, 0); ctx.stroke();

    ctx.fillStyle = wep.metal;
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 1.5;
    beginRoundRectC(ctx, 11, -8, 5, 16, 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-9, 0, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    drawWeaponGem(ctx, wep, 13.5, 0, 3, t, flash);
    drawWeaponMuzzle(ctx, wep, 62, 0, 6, flash);
  },

  // Golden staff with a sun-crown on top.
  crown(ctx, wep, t, flash) {
    ctx.strokeStyle = weaponWoodGradient(ctx, 0, 52, wep);
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(50, 0); ctx.stroke();

    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 2;
    for (const rx of [6, 22]) {
      ctx.beginPath(); ctx.moveTo(rx, -3.8); ctx.lineTo(rx, 3.8); ctx.stroke();
    }

    // the crown: band + three points
    ctx.fillStyle = wep.metal;
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 1.6;
    beginRoundRectC(ctx, 44, -6, 12, 12, 3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(44, -6); ctx.lineTo(40, -13); ctx.lineTo(48, -8); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(44, 6); ctx.lineTo(40, 13); ctx.lineTo(48, 8); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(50, -6); ctx.lineTo(52, -15); ctx.lineTo(56, -6); ctx.closePath();
    ctx.fill(); ctx.stroke();

    drawWeaponGem(ctx, wep, 50.5, 0, 4.4, t, flash);

    // sun rays around the crown while it is shooting
    if (flash > 0) {
      ctx.strokeStyle = 'rgba(' + wep.glow + ', 0.8)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 3;
        ctx.beginPath();
        ctx.moveTo(50.5 + Math.cos(a) * 9, Math.sin(a) * 9);
        ctx.lineTo(50.5 + Math.cos(a) * 13, Math.sin(a) * 13);
        ctx.stroke();
      }
    }
    drawWeaponMuzzle(ctx, wep, 64, 0, 7, flash);
  },

  // War hammer: long haft, big double head block.
  hammer(ctx, wep, t, flash) {
    ctx.strokeStyle = weaponWoodGradient(ctx, -10, 44, wep);
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(44, 0); ctx.stroke();

    // straps near the grip
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 2.5;
    for (const rx of [-4, 4]) {
      ctx.beginPath(); ctx.moveTo(rx, -4); ctx.lineTo(rx, 4); ctx.stroke();
    }

    // head
    ctx.fillStyle = wep.metal;
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 2;
    beginRoundRectC(ctx, 36, -13, 16, 26, 3); ctx.fill(); ctx.stroke();
    // rivets
    ctx.fillStyle = wep.metalEdge;
    for (const ry of [-7, 7]) {
      ctx.beginPath(); ctx.arc(44, ry, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    // glowing rune on the face
    ctx.strokeStyle = 'rgba(' + wep.glow + ', 0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, -6); ctx.lineTo(50, 6);
    ctx.moveTo(46, 0); ctx.lineTo(54, 0);
    ctx.stroke();

    drawWeaponGem(ctx, wep, 44, 0, 3.4, t, flash);
    drawWeaponMuzzle(ctx, wep, 56, 0, 7, flash);
  },

  // Trident: three prongs with a gem in the middle.
  trident(ctx, wep, t, flash) {
    ctx.strokeStyle = weaponWoodGradient(ctx, -8, 48, wep);
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(48, 0); ctx.stroke();

    // collar
    ctx.fillStyle = wep.metal;
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 1.5;
    beginRoundRectC(ctx, 42, -8, 6, 16, 2); ctx.fill(); ctx.stroke();

    // prongs
    ctx.strokeStyle = wep.metal;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(48, 0); ctx.lineTo(66, 0); ctx.stroke();
    for (const ay of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(48, 0);
      ctx.quadraticCurveTo(56, ay * 11, 62, ay * 9);
      ctx.stroke();
      // barb
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(60, ay * 8.5); ctx.lineTo(57, ay * 13); ctx.stroke();
      ctx.lineWidth = 3;
    }

    drawWeaponGem(ctx, wep, 48, 0, 4, t, flash);
    drawWeaponMuzzle(ctx, wep, 68, 0, 7, flash);
  },

  // Crescent battle axe on a long haft.
  axe(ctx, wep, t, flash) {
    ctx.strokeStyle = weaponWoodGradient(ctx, -12, 50, wep);
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(50, 0); ctx.stroke();

    // the crescent blade: one big arc + a small counter blade
    ctx.fillStyle = wep.metal;
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(40, -2);
    ctx.quadraticCurveTo(52, -20, 64, -6);
    ctx.quadraticCurveTo(52, -4, 46, 2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(40, 2);
    ctx.quadraticCurveTo(50, 12, 58, 8);
    ctx.quadraticCurveTo(50, 4, 46, -1);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // binding
    ctx.strokeStyle = wep.metalEdge;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(38, -5); ctx.lineTo(38, 5); ctx.stroke();

    drawWeaponGem(ctx, wep, 41, 0, 3.2, t, flash);
    drawWeaponMuzzle(ctx, wep, 64, 0, 6, flash);
  },

  // Short wand with a crescent tip wrapped around a gem.
  wand(ctx, wep, t, flash) {
    ctx.strokeStyle = weaponWoodGradient(ctx, -8, 24, wep);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(26, 0); ctx.stroke();

    // crescent tip
    ctx.strokeStyle = wep.metal;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(34, 0, 9, Math.PI * 0.35, Math.PI * 1.65, true);
    ctx.stroke();

    drawWeaponGem(ctx, wep, 30, 0, 4, t, flash);
    drawWeaponMuzzle(ctx, wep, 40, 0, 6, flash);
  },
};
