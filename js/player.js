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
    this.maxHealth = 3;
    this.health = this.maxHealth;
    this.invuln = 0;        // seconds of invulnerability after a hit
    this.shootCooldown = 0; // seconds until the next bolt may fire
    this.shootFlash = 0;    // muzzle flash timer
    this.coyote = 0;        // grace time to jump after walking off a ledge
    this.jumpBuffer = 0;    // remembers a jump pressed just before landing
  }

  get rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
  get centerX() { return this.x + this.w / 2; }
  get centerY() { return this.y + this.h / 2; }

  respawn() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.invuln = 1.2;
  }

  update(dt, input, platforms) {
    this.animTime += dt;

    // --- horizontal movement (smoothed towards the target speed)
    const move = (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);
    const targetVx = move * this.speed;
    this.vx += (targetVx - this.vx) * Math.min(1, dt * 14);
    if (move !== 0) this.facing = move;

    // --- jumping (coyote time + input buffering = forgiving controls)
    if (input.justPressed('jump')) this.jumpBuffer = 0.12;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.coyote = this.onGround ? 0.1 : Math.max(0, this.coyote - dt);
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.vy = -this.jumpVelocity;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.onGround = false;
    }
    // releasing jump early cuts the jump short (variable jump height)
    if (!input.isDown('jump') && this.vy < -260) this.vy = -260;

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
      if (!platformSolid(p) || !rectsOverlap(this.rect, p.rect)) continue;
      if (this.vx > 0) this.x = p.rect.x - this.w;
      else if (this.vx < 0) this.x = p.rect.x + p.rect.w;
      this.vx = 0;
    }
    // vertical
    this.y += this.vy * dt;
    for (const p of platforms) {
      if (!platformSolid(p) || !rectsOverlap(this.rect, p.rect)) continue;
      if (this.vy > 0) {           // landed on top
        this.y = p.rect.y - this.h;
        this.vy = 0;
        this.onGround = true;
        this.groundPlatform = p;
        if (p.type === 'crumble' || p.type === 'cracked') p.touched = true;
      } else if (this.vy < 0) {    // bumped the underside
        this.y = p.rect.y + p.rect.h;
        this.vy = 0;
      }
    }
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

    // blaster arm on the shoulder (the skin colours it; the bolt stays cyan)
    ctx.fillStyle = sk.arms;
    ctx.strokeStyle = sk.outline;
    ctx.lineWidth = 2;
    beginRoundRect(10, 27 + bob, 15, 8, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = sk.muzzle;
    ctx.beginPath();
    ctx.arc(26, 31 + bob, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (this.shootFlash > 0) {
      ctx.fillStyle = 'rgba(160, 225, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(29, 31 + bob, 9, 0, Math.PI * 2);
      ctx.fill();
    }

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
