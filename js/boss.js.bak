// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - boss.js
// THE OBSIDIAN KING - the giant boss. He faces Sir Nova, leaps
// at him and calls down attacks (handled by main.js). Defeating
// him frees the blue coin that ends the level.
// ============================================================

class Boss {
  constructor(data) {
    this.x = data.x;
    this.y = data.y;
    this.homeY = data.y;   // the height he stands at
    this.w = 180;
    this.h = 150;
    // five times tougher than the old 12-hp king
    this.maxHp = 60;
    this.hp = 60;
    this.dir = -1;         // faces Sir Nova
    this.state = 'ground'; // 'ground' or 'air' (mid-leap)
    this.vx = 0;
    this.vy = 0;
    this.attackTimer = 1.5;
    this.hitFlash = 0;
    this.landed = false;   // set on the frame a leap touches down
    this.dead = false;
    this.wobble = Math.random() * Math.PI * 2;
  }

  get rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
  get centerX() { return this.x + this.w / 2; }

  update(dt, player) {
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.dir = player.centerX > this.centerX ? 1 : -1;

    // the leap arc (snappy: fast rise, heavy fall)
    if (this.state === 'air') {
      this.x += this.vx * dt;
      this.x = Math.max(20, Math.min(LEVEL.WORLD_WIDTH - this.w - 20, this.x));
      this.y += this.vy * dt;
      this.vy += 1700 * dt;
      if (this.vy > 0 && this.y >= this.homeY) {
        this.y = this.homeY;
        this.vy = 0;
        this.state = 'ground';
        this.landed = true;
      }
    }
  }

  takeHit() {
    this.hp -= 1;
    this.hitFlash = 0.12;
  }

  draw(ctx, time) {
    const bottom = this.y + this.h;
    const breathe = this.state === 'air' ? 0 : Math.sin(time * 3 + this.wobble);
    const rx = this.w / 2 - 8 + breathe * 4;
    const ry = this.h / 2 - 6 - breathe * 3;
    const cy = bottom - ry - (this.state === 'air' ? 6 : 0);
    const cx = this.centerX;

    // huge dark body
    const grad = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    grad.addColorStop(0, '#4a3a6f');
    grad.addColorStop(1, '#1f1533');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#120b22';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // golden crown
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 3;
    const crownY = cy - ry + 2;
    const cw = 76;
    ctx.beginPath();
    ctx.moveTo(cx - cw / 2, crownY);
    ctx.lineTo(cx - cw / 2, crownY - 16);
    ctx.lineTo(cx - cw / 4, crownY - 7);
    ctx.lineTo(cx, crownY - 30);
    ctx.lineTo(cx + cw / 4, crownY - 7);
    ctx.lineTo(cx + cw / 2, crownY - 16);
    ctx.lineTo(cx + cw / 2, crownY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // angry eyes that follow Sir Nova
    const look = this.dir * 6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - 26 + look, cy - 18, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 26 + look, cy - 18, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d92f3f';
    ctx.beginPath();
    ctx.arc(cx - 26 + look * 1.4, cy - 18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 26 + look * 1.4, cy - 18, 5, 0, Math.PI * 2);
    ctx.fill();

    // angry brows
    ctx.strokeStyle = '#120b22';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 42 + look, cy - 40);
    ctx.lineTo(cx - 14 + look, cy - 30);
    ctx.moveTo(cx + 42 + look, cy - 40);
    ctx.lineTo(cx + 14 + look, cy - 30);
    ctx.stroke();

    // frowning mouth with two teeth
    ctx.strokeStyle = '#0d0718';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx + look, cy + 30, 24, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - 14 + look, cy - 2);
    ctx.lineTo(cx - 4 + look, cy - 2);
    ctx.lineTo(cx - 9 + look, cy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 4 + look, cy - 2);
    ctx.lineTo(cx + 14 + look, cy - 2);
    ctx.lineTo(cx + 9 + look, cy + 8);
    ctx.closePath();
    ctx.fill();

    // white flash while recently hit
    if (this.hitFlash > 0) {
      ctx.globalAlpha = Math.min(0.7, this.hitFlash * 5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}
