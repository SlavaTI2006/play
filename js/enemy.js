// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - enemy.js
// The "Gloom Slime": a grumpy orange blob that patrols back
// and forth between fixed bounds. Two magic bolts defeat it.
// ============================================================

class Enemy {
  constructor(data) {
    this.x = data.x;
    this.y = data.y;
    this.w = 48;
    this.h = 40;
    this.minX = data.minX; // patrol bounds for the LEFT edge
    this.maxX = data.maxX;
    this.speed = data.speed || 85; // later levels spawn faster slimes
    this.dir = 1;
    this.baseHp = data.hp || 2;    // the slime's designed toughness
    // 'normal' | 'laser' | 'shooter'
    //   shooter = the gray slime: 10 hp, and it only fires back when it
    //   has just been hit (a 20% roll on every bolt that lands on it).
    this.kind = data.kind || 'normal';
    if (this.kind === 'shooter') this.baseHp = 10;
    // The red and orange (non-laser) slimes are twice as tough as before;
    // the blue laser slimes and the gray shooters keep their exact hp.
    this.maxHp = this.kind === 'normal' ? this.baseHp * 2 : this.baseHp;
    this.hp = this.maxHp;
    if (this.kind === 'laser') this.shootCooldown = 1 + Math.random() * 0.8;
    this.counterCooldown = 0; // gray slimes pause a moment between shots
    this.baseY = data.y;       // the ledge they hop back to
    this.vy = 0;               // hopping off the ground
    this.jumpTimer = 0.6 + Math.random() * 1.4;
    this.hitFlash = 0;     // brief white flash after being hit
    this.dead = false;
    this.wobble = Math.random() * Math.PI * 2; // desync the idle animation
  }

  get rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }

  update(dt) {
    this.x += this.dir * this.speed * dt;
    if (this.x <= this.minX) { this.x = this.minX; this.dir = 1; }
    if (this.x >= this.maxX) { this.x = this.maxX; this.dir = -1; }
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.kind === 'laser') this.shootCooldown -= dt;
    this.counterCooldown = Math.max(0, this.counterCooldown - dt);

    // gray shooters hop in place - annoying little bouncers
    if (this.kind === 'shooter') {
      this.vy += 2200 * dt;
      this.y += this.vy * dt;
      if (this.y >= this.baseY) {
        this.y = this.baseY;
        this.vy = 0;
        this.jumpTimer -= dt;
        if (this.jumpTimer <= 0) {
          this.vy = -720;
          this.jumpTimer = 0.7 + Math.random() * 1.3;
        }
      }
    }
  }

  // `dmg` comes from the weapon: a hammer bolt takes 4, a wand 1.
  takeHit(dmg = 1) {
    this.hp -= dmg;
    this.hitFlash = 0.15;
    if (this.hp <= 0) this.dead = true;
  }

  // Heavier weapons shove a slime further along its patrol path.
  knockback(px) {
    this.dir = px >= this.x + this.w / 2 ? 1 : -1;
    this.x = clamp(this.x + px * this.dir, this.minX, this.maxX);
  }

  draw(ctx, time) {
    const cx = this.x + this.w / 2;
    const bottom = this.y + this.h;
    const breathe = Math.sin(time * 5 + this.wobble);
    const rx = this.w / 2 - 3 + breathe * 2;
    const ry = this.h / 2 - 3 - breathe * 1.5;
    const cy = bottom - ry; // body center

    // body color by kind: orange normal, dark red tank, blue laser,
    // gray shooter
    const skin = this.kind === 'laser'
      ? { top: '#6fb4ff', bottom: '#2f5fd0', dark: '#1c3f8f' }
      : this.kind === 'shooter'
        ? { top: '#c8ccd4', bottom: '#7d848f', dark: '#4f555f' }
        : (this.baseHp > 2
          ? { top: '#e83a2f', bottom: '#9c1f14', dark: '#701810' }
          : { top: '#ff9d47', bottom: '#e2482f', dark: '#8f2418' });

    // spikes (drawn first so the body covers their bases)
    ctx.fillStyle = skin.dark;
    ctx.strokeStyle = skin.dark;
    ctx.lineWidth = 2;
    for (const dx of [-15, 0, 15]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 7, cy - ry * 0.45);
      ctx.lineTo(cx + dx + 7, cy - ry * 0.45);
      ctx.lineTo(cx + dx, cy - ry - 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // body
    const grad = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    grad.addColorStop(0, skin.top);
    grad.addColorStop(1, skin.bottom);
    ctx.fillStyle = grad;
    ctx.strokeStyle = skin.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // feet
    ctx.fillStyle = '#c23a20';
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.55, bottom - 4, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + rx * 0.55, bottom - 4, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // face (looks where it walks)
    const look = this.dir * 2.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - 9 + look, cy - 3, 5.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 9 + look, cy - 3, 5.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1010';
    ctx.beginPath();
    ctx.arc(cx - 9 + look * 1.6, cy - 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 9 + look * 1.6, cy - 3, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // angry eyebrows
    ctx.strokeStyle = '#7e1d10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 15 + look, cy - 12);
    ctx.lineTo(cx - 4 + look, cy - 7);
    ctx.moveTo(cx + 15 + look, cy - 12);
    ctx.lineTo(cx + 4 + look, cy - 7);
    ctx.stroke();

    // frown
    ctx.beginPath();
    ctx.arc(cx + look, cy + 9, 5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // white flash while recently hit
    if (this.hitFlash > 0) {
      ctx.globalAlpha = Math.min(0.85, this.hitFlash * 6);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // gray shooters wear a little barrel on their head and flash it
    // red just after it fired back
    if (this.kind === 'shooter') {
      ctx.fillStyle = '#3a3f47';
      ctx.strokeStyle = '#22262c';
      ctx.lineWidth = 2;
      beginRoundRect(cx - 5, cy - ry - 16, 10, 18, 3);
      ctx.fill();
      ctx.stroke();
      if (this.counterCooldown > 0.85) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (this.counterCooldown - 0.85) * 4);
        ctx.fillStyle = '#ffd0a0';
        ctx.beginPath();
        ctx.arc(cx, cy - ry - 18, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

// ============================================================
// The friendly green heal slime: wanders slowly and gives Sir
// Nova a heart when he walks into it. Projectiles pass through
// it and it cannot be hurt - it just wants to help.
// ============================================================

class HealSlime {
  constructor(data) {
    this.x = data.x;
    this.y = data.y;
    this.w = 44;
    this.h = 36;
    this.minX = data.minX;
    this.maxX = data.maxX;
    this.speed = 40;
    this.dir = 1;
    this.used = false; // set when it gives away its heart
    this.wobble = Math.random() * Math.PI * 2;
  }

  get rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }

  update(dt) {
    this.x += this.dir * this.speed * dt;
    if (this.x <= this.minX) { this.x = this.minX; this.dir = 1; }
    if (this.x >= this.maxX) { this.x = this.maxX; this.dir = -1; }
  }

  draw(ctx, time) {
    const cx = this.x + this.w / 2;
    const bottom = this.y + this.h;
    const breathe = Math.sin(time * 4 + this.wobble);
    const rx = this.w / 2 - 3 + breathe * 2;
    const ry = this.h / 2 - 3 - breathe * 1.5;
    const cy = bottom - ry;

    // happy green body
    const grad = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    grad.addColorStop(0, '#9df07a');
    grad.addColorStop(1, '#3fa84f');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#2f7f38';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // friendly eyes
    const look = this.dir * 2;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - 8 + look, cy - 3, 5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 8 + look, cy - 3, 5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c3312';
    ctx.beginPath();
    ctx.arc(cx - 8 + look * 1.6, cy - 3, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 8 + look * 1.6, cy - 3, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // smile
    ctx.strokeStyle = '#2f7f38';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx + look, cy + 6, 6, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();

    // little heart bobbing above its head
    const bob = Math.sin(time * 3 + this.wobble) * 3;
    drawHeart(cx, cy - ry - 14 + bob, 8, true);
  }
}
