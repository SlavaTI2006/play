// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - projectile.js
// Magic bolts. Sir Nova's are cyan; the blue laser slimes fire
// purple hostile bolts aimed straight at him.
// ============================================================

class Projectile {
  constructor(x, y, vx, vy, hostile = false, kind = 'laser', homing = 0) {
    this.x = x;
    this.y = y;          // center of the bolt
    this.vx = vx;        // velocity in px/s
    this.vy = vy;
    this.hostile = hostile;
    this.kind = kind;    // 'bolt' (Sir Nova), 'laser', 'fire'
    this.homing = homing; // rad/s the bolt can turn toward Sir Nova
    this.w = 24;
    this.h = 10;
    this.age = 0;
    this.dead = false;   // flagged when it should be removed

    // the gray slime's return shot: a flat stone-gray capsule
    if (this.kind === 'gray') {
      this.glow = 'rgba(200, 210, 225, 0.9)';
      this.trailColor = '#b8bfca';
      this.tailColor = '#6d747f';
      this.headColor = '#f4f7fb';
    }

    // the player's bolts take their colours AND stats from the weapon
    this.damage = 1;
    if (!hostile) {
      const wep = (typeof equippedWeapon === 'function') ? equippedWeapon() : null;
      if (wep) {
        this.glow = 'rgba(' + wep.glow + ', 0.95)';
        this.trailColor = wep.bolt;
        this.tailColor = wep.bolt;
        this.headColor = wep.boltHead;
        this.damage = wep.damage || 1;
        this.w = wep.size || 24;
        this.h = Math.max(8, Math.round(this.w * 0.42));
      }
    }
  }

  get rect() {
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }

  update(dt) {
    // homing bolts (the king's lasers) chase Sir Nova for a short
    // while - fast enough to feel smart, short enough to dodge
    if (this.homing > 0 && this.age < 1.5 &&
        typeof Game !== 'undefined' && Game.player) {
      const p = Game.player;
      const target = Math.atan2(p.centerY - this.y, p.centerX - this.x);
      const cur = Math.atan2(this.vy, this.vx);
      let diff = target - cur;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turn = clamp(diff, -this.homing * dt, this.homing * dt);
      const ang = cur + turn;
      const speed = Math.hypot(this.vx, this.vy);
      this.vx = Math.cos(ang) * speed;
      this.vy = Math.sin(ang) * speed;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.age += dt;

    // Remove the bolt once it leaves the visible screen (or after a
    // safety timeout). The view follows the knight, so a bolt that
    // flies off the left/right edge is gone even if the level goes on.
    const inView = typeof Game !== 'undefined' && Game.state === 'playing' &&
                   typeof VIEW_W !== 'undefined';
    const viewL = inView ? Game.cameraX - 80 : -60;
    const viewR = inView ? Game.cameraX + VIEW_W + 80 : LEVEL.WORLD_WIDTH + 60;
    if (this.x < Math.max(-60, viewL) || this.x > Math.min(LEVEL.WORLD_WIDTH + 60, viewR) ||
        this.y < -60 || this.y > LEVEL.DEATH_Y || this.age > 4) {
      this.dead = true;
    }
  }

  draw(ctx) {
    // the boss's fireballs are round, flickering embers
    if (this.kind === 'fire') {
      const flick = 1 + Math.sin(this.age * 30) * 0.15;
      ctx.save();
      ctx.shadowColor = 'rgba(255, 120, 40, 0.95)';
      ctx.shadowBlur = 16;
      const g = ctx.createRadialGradient(this.x, this.y, 1, this.x, this.y, 9 * flick);
      g.addColorStop(0, '#fff3c0');
      g.addColorStop(0.5, '#ff9a3c');
      g.addColorStop(1, '#e2482f');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 9 * flick, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const glow = this.glow || (this.hostile ? 'rgba(170, 120, 255, 0.95)' : 'rgba(90, 190, 255, 0.9)');
    const trail = this.trailColor || (this.hostile ? '#b48cff' : '#7fd0ff');
    const tail = this.tailColor || (this.hostile ? '#7a4fe0' : '#3f9fe8');
    const head = this.headColor || (this.hostile ? '#e8d8ff' : '#ffffff');

    // trail direction: backwards along the velocity
    const len = Math.hypot(this.vx, this.vy) || 1;
    const tx = -this.vx / len;
    const ty = -this.vy / len;

    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;

    // fading trail behind the bolt
    ctx.fillStyle = trail;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(this.x + tx * 16, this.y + ty * 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.arc(this.x + tx * 28, this.y + ty * 28, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // glowing capsule body (bright at the front)
    const g = ctx.createLinearGradient(this.x - this.w / 2, 0, this.x + this.w / 2, 0);
    const left = this.vx >= 0 ? tail : head;
    const right = this.vx >= 0 ? head : tail;
    g.addColorStop(0, left);
    g.addColorStop(1, right);
    ctx.fillStyle = g;
    beginRoundRect(this.x - this.w / 2, this.y - this.h / 2, this.w, this.h, this.h / 2);
    ctx.fill();

    ctx.restore();
  }
}
