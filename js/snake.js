// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - snake.js
// THE BURROWER: a giant snake under the sand of THE SUNKEN COIL.
//
//   surface  - the whole neck and head rise out of the sand: it
//              glides at Sir Nova, lunges to bite (head first), and
//              spits acid at him from range.
//   buried   - a sand mound shows where it is; it heals a little,
//              can tear a hole under the knight, and can be stomped.
//   eating   - it swallows the knight: he wakes at the start of the
//              level (game over only if it was his last heart).
//
// The LAST COIN hangs from a pole above where the snake lives and can
// only be taken once the snake is dead.
// ============================================================

class Snake {
  constructor(data) {
    this.x = data.x;                 // LEFT edge of the body
    this.y = 620;                    // bottom of the arena floor
    this.w = 150;
    this.h = 132;                    // how tall the neck stands
    this.minX = data.minX;
    this.maxX = data.maxX;
    this.maxHp = data.hp || 24;
    this.hp = this.maxHp;
    this.coin = data.coin;
    this.dir = 1;

    this.state = 'surface';          // 'surface' | 'diving' | 'under' | 'rising'
    this.rise = 1;                   // 0..1 how far out of the sand it stands
    this.timer = 4 + Math.random() * 2;
    this.attackTimer = 2.0;

    this.lunge = 0;                  // snap animation timer
    this.lungeExt = 0;               // 0..1 how far the head has lunged out
    this.biting = false;

    this.spitCooldown = 1.5;         // seconds to the next acid spit
    this.spitFlash = 0;              // mouth glow right after spitting

    this.eatAnim = null;             // {t,x,y} while swallowing
    this.healTime = 0;               // seconds of healing left while buried
    this.stomps = 0;                 // stomps taken while buried
    this.hole = null;                // {x,w,y,timer} torn in the floor
    this.stompTimer = 0;             // ticks while Sir Nova stands on the mound

    this.hitFlash = 0;
    this.dead = false;
    this.wobble = Math.random() * Math.PI * 2;
  }

  get cx() { return this.x + this.w / 2; }

  // Where the head is, including how far a bite has thrown it forward.
  get headX() { return this.cx + this.dir * 120 * this.lungeExt; }

  // The hitbox exists while the head is really out of the ground.
  get rect() {
    if (this.state === 'under' || this.rise < 0.45) return null;
    const headH = this.h * this.rise;
    return {
      x: this.headX - this.w / 2 + 8,
      y: this.y - headH,
      w: this.w - 16,
      h: headH,
    };
  }

  // The sand mound above the buried snake: solid ground to stand on.
  get moundRect() {
    if (this.dead || this.rise >= 0.5) return null;
    return { x: this.cx - 58, y: this.y - 26, w: 116, h: 26 };
  }

  // ---- damage ----

  // Bolts: only land on a surfaced head.
  takeHit(dmg = 1) {
    if (this.dead) return false;
    if (this.state === 'under' || this.rise < 0.45) return false;
    this.hp -= dmg;
    this.hitFlash = 0.15;
    this.lunge = Math.max(this.lunge, 0.1);
    if (this.hp <= 0) return this._die();
    return false;
  }

  // Stomp: jumping on the buried snake hurts it, and three stomps in a
  // row make it erupt back out of the sand.
  takeStomp(dmg = 2) {
    if (this.dead) return false;
    if (this.rise >= 0.5) return false;
    this.hp -= dmg;
    this.hitFlash = 0.12;
    this.stomps = (this.stomps || 0) + 1;
    if (this.hp <= 0) return this._die();
    if (this.stomps >= 3 && this.state === 'under') {
      this.stomps = 0;
      this.state = 'rising';
      this.timer = 0.35;
      this.rise = 0;
      this.healTime = 0;
    }
    return false;
  }

  _die() {
    this.hp = 0;
    this.dead = true;
    this.state = 'under';
    this.rise = 0;
    return true;
  }

  // ---- the brain ----

  update(dt, player, game) {
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.lunge = Math.max(0, this.lunge - dt);
    this.spitFlash = Math.max(0, this.spitFlash - dt);

    if (this.hole) {
      this.hole.timer -= dt;
      if (this.hole.timer <= 0) this.hole = null;
    }
    if (this.eatAnim) {
      this.eatAnim.t += dt;
      if (this.eatAnim.t > 0.8) this.eatAnim = null;
      return;
    }
    if (this.dead) return;

    const pCx = player.centerX;
    const pFeet = player.y + player.h;
    this.dir = pCx > this.headX ? 1 : -1;

    if (this.state === 'surface') {
      // rise fully, then glide at Sir Nova
      this.rise = Math.min(1, this.rise + dt * 2.2);
      if (this.rise >= 1) {
        const speed = 100;
        this.x += Math.sign(pCx - this.cx) * speed * dt;
        this.x = clamp(this.x, this.minX, this.maxX);
      }

      // --- acid spit: from range, arcing at the knight ---
      this.spitCooldown -= dt;
      const dist = Math.abs(pCx - this.headX);
      if (this.spitCooldown <= 0 && this.rise > 0.9 && !this.biting && dist > 150) {
        this.spitCooldown = 2.2 + Math.random() * 1.1;
        this.spit(player, game);
      }

      // --- lunge bite: up close the head shoots out ---
      this.attackTimer -= dt;
      if (this.attackTimer <= 0 && !this.biting) {
        this.attackTimer = 1.8 + Math.random() * 0.9;
        if (dist < 260) this.startBite();
      }
      if (this.biting) {
        this.lungeExt = Math.min(1, this.lungeExt + dt * 6);
        this.lunge = 0.5;
        // the HEAD bites, not a radius around the body
        if (dist < 118 && Math.abs(pFeet - this.y) < 110) {
          this.biting = false;
          this.eatPlayer(player, game);
        }
        // a bite that misses snaps shut after reaching full stretch
        if (this.lungeExt >= 1) this.biteWhiff = (this.biteWhiff || 0) + dt;
        if (this.biteWhiff > 0.18) { this.biting = false; this.biteWhiff = 0; }
      } else {
        this.lungeExt = Math.max(0, this.lungeExt - dt * 4.5);
      }

      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'diving';
        this.timer = 0.55;
        this.biting = false;
      }
    } else if (this.state === 'diving') {
      this.rise = Math.max(0, this.rise - dt * 3.2);
      this.lungeExt = Math.max(0, this.lungeExt - dt * 4);
      this.timer -= dt;
      if (this.timer <= 0) {
        this.x = (Math.random() < 0.5)
          ? clamp(pCx - this.w / 2, this.minX, this.maxX)
          : this.minX + Math.random() * (this.maxX - this.minX);
        this.state = 'under';
        this.timer = 1.2 + Math.random() * 1.2;
      }
    } else if (this.state === 'under') {
      // slow, limited healing
      if (this.healTime > 0) {
        this.hp = Math.min(this.maxHp, this.hp + (this.maxHp * 0.09) / this.healTime * dt);
        this.healTime -= dt;
      }
      this.x = clamp(this.x + this.dir * 70 * dt, this.minX, this.maxX);
      this.timer -= dt;

      // under the knight's feet: tear a hole in the floor
      if (!this.hole && this.timer > 0.45 && this.timer < 1.05 &&
          Math.abs(pCx - this.cx) < 60) {
        game.snakeTearHole(this);
        this.timer = 0.45;
      }
      if (this.hole) this.timer = Math.max(this.timer, 1.0);

      if (this.timer <= 0) {
        this.state = 'rising';
        this.timer = 0.5;
        this.healTime = 0;
        this.stomps = 0;
      }
    } else if (this.state === 'rising') {
      this.rise = Math.min(1, this.rise + dt * 2.4);
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'surface';
        this.timer = 4 + Math.random() * 2;
        this.attackTimer = 0.5;
        this.spitCooldown = 1.0;
        this.biting = false;
        // bursting up right under the knight: the head takes him
        if (Math.abs(pCx - this.cx) < 80 && pFeet > 560) {
          this.eatPlayer(player, game);
        }
      }
    }
  }

  startBite() {
    this.biting = true;
    this.lungeExt = 0;
    this.biteWhiff = 0;
    this.lunge = 0.4;
  }

  // Hock a glob of acid at Sir Nova. It arcs, so standing still under
  // it is what actually gets you hit.
  spit(player, game) {
    const ox = this.headX + this.dir * 26;
    const oy = this.y - this.h * this.rise * 0.62;
    const tx = player.centerX;
    const ty = player.y + player.h * 0.5;
    const dx = tx - ox;
    const dist = Math.abs(dx);
    const flight = clamp(dist / 420, 0.35, 1.1);
    const g = 1500;                          // arc gravity
    const vx = dx / flight;
    const dy = ty - oy;
    const vy = (dy - 0.5 * g * flight * flight) / flight;
    this.lunge = 0.22;
    this.spitFlash = 0.35;
    game.spawnSnakeSpit(ox, oy, vx, vy, g);
  }

  eatPlayer(player, game) {
    if (this.eatAnim) return;
    if (player.invuln > 0) return;
    this.biting = false;
    this.eatAnim = { t: 0, x: player.centerX, y: player.centerY };
    game.onSnakeEat();
  }

  // ---------------- drawing ----------------
  draw(ctx, time) {
    const bottom = this.y;
    const t = time;
    const baseCx = this.cx;

    // ============ SAND MOUND (while buried) ============
    if (this.rise < 1 && !this.dead) {
      const mound = 1 - this.rise;
      const squash = this.stompTimer > 0 ? 0.5 : 1;
      const bulge = Math.sin(t * 5 + this.wobble) * 7;
      const mw = 62 + 16 * mound + bulge;
      const mh = (18 * mound + 6) * squash;

      ctx.save();
      ctx.fillStyle = 'rgba(70, 45, 20, 0.30)';
      ctx.beginPath();
      ctx.ellipse(baseCx, bottom - 1, mw + 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const mg = ctx.createLinearGradient(0, bottom - mh * 2, 0, bottom);
      mg.addColorStop(0, '#e8c894');
      mg.addColorStop(0.55, '#c9a46a');
      mg.addColorStop(1, '#8f6a42');
      ctx.fillStyle = mg;
      ctx.strokeStyle = '#6e5028';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(baseCx - mw, bottom);
      ctx.quadraticCurveTo(baseCx - mw * 0.5, bottom - mh * 2.1, baseCx, bottom - mh * 2);
      ctx.quadraticCurveTo(baseCx + mw * 0.5, bottom - mh * 2.1, baseCx + mw, bottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(120, 88, 48, 0.45)';
      ctx.lineWidth = 1.5;
      for (let i = 1; i <= 3; i++) {
        const yy = bottom - (mh * 2) * (i / 4);
        const w = mw * (1 - i * 0.18);
        ctx.beginPath();
        ctx.moveTo(baseCx - w * 0.8, yy);
        ctx.quadraticCurveTo(baseCx, yy - 3, baseCx + w * 0.8, yy);
        ctx.stroke();
      }
      ctx.fillStyle = '#b8915c';
      for (const dx of [-mw * 0.92, mw * 0.88]) {
        ctx.beginPath();
        ctx.arc(baseCx + dx, bottom - 3, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (this.state === 'under' && Math.random() < 0.3) {
        spawnBurst(baseCx, bottom - 4, '#d8b884', 1, 40);
      }
    }

    if (this.rise <= 0.02) {
      this._drawPole(ctx);
      return;
    }

    // ============ SURFACED SNAKE ============
    const rh = this.h * this.rise;          // neck height
    const hx = this.headX;                  // head x (lunges forward)
    const cy = bottom - rh + 8;             // head centre height
    const look = this.dir * 6;
    const open = this.lunge > 0 ? 28 : (this.spitFlash > 0 ? 16 : 9);

    ctx.save();

    // ---- coiled body rising from the sand ----
    const bodyPath = () => {
      ctx.beginPath();
      ctx.moveTo(baseCx - 40, bottom + 8);
      ctx.bezierCurveTo(baseCx - 110, bottom - rh * 0.30, baseCx - 84, cy + 30, baseCx - 26, cy + 18);
    };
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#16280b';
    ctx.lineWidth = 58;
    bodyPath(); ctx.stroke();
    const bg = ctx.createLinearGradient(baseCx - 90, cy, baseCx + 20, cy);
    bg.addColorStop(0, '#33571c');
    bg.addColorStop(0.45, '#6fae3c');
    bg.addColorStop(1, '#42691f');
    ctx.strokeStyle = bg;
    ctx.lineWidth = 50;
    bodyPath(); ctx.stroke();

    // scale arcs on the coil
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = '#22380f';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(baseCx - 46 - Math.sin(i) * 10, bottom - i * 15, 12, Math.PI * 0.12, Math.PI * 0.88, true);
      ctx.stroke();
    }
    ctx.restore();

    // ---- neck: thick at the base, curving to the head ----
    const neck = ctx.createLinearGradient(baseCx - 40, 0, baseCx + 40, 0);
    neck.addColorStop(0, '#3f6a26');
    neck.addColorStop(0.32, '#8fc45a');
    neck.addColorStop(0.68, '#6fa838');
    neck.addColorStop(1, '#27470f');
    ctx.fillStyle = neck;
    ctx.strokeStyle = '#16280b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(baseCx - 44, bottom);
    ctx.quadraticCurveTo(baseCx - 38, bottom - rh * 0.55, hx - 40, cy + 6);
    ctx.lineTo(hx + 40, cy + 6);
    ctx.quadraticCurveTo(baseCx + 38, bottom - rh * 0.55, baseCx + 44, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // belly plates down the neck
    for (let i = 0; i < 6; i++) {
      const f = i / 6;
      const yy = cy + 20 + f * (bottom - cy - 16);
      if (yy > bottom - 2) break;
      const px = hx + (baseCx - hx) * f;
      const bw = 30 - f * 6;
      const pg = ctx.createLinearGradient(px - bw, 0, px + bw, 0);
      pg.addColorStop(0, '#cfc79a');
      pg.addColorStop(0.5, '#f7f0c6');
      pg.addColorStop(1, '#cfc79a');
      ctx.fillStyle = pg;
      ctx.strokeStyle = 'rgba(110, 100, 62, 0.5)';
      ctx.lineWidth = 1;
      beginRoundRect(px - bw, yy, bw * 2, 10, 4);
      ctx.fill();
      ctx.stroke();
    }

    // ---- head shadow ----
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(hx, cy + 34, 42, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ---- the head plate ----
    const hg = ctx.createRadialGradient(hx - 14, cy - 26, 4, hx, cy - 6, 60);
    hg.addColorStop(0, '#c3e88d');
    hg.addColorStop(0.42, '#7fbf4a');
    hg.addColorStop(1, '#365a1a');
    ctx.fillStyle = hg;
    ctx.strokeStyle = '#16280b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(hx - 48, cy + 14);
    ctx.quadraticCurveTo(hx - 56, cy - 34, hx - 20, cy - 50);
    ctx.quadraticCurveTo(hx, cy - 58, hx + 20, cy - 50);
    ctx.quadraticCurveTo(hx + 56, cy - 34, hx + 48, cy + 14);
    ctx.quadraticCurveTo(hx + 26, cy + 34, hx, cy + 34);
    ctx.quadraticCurveTo(hx - 26, cy + 34, hx - 48, cy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // snout highlight
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#e4ffb8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(hx - 16, cy - 42);
    ctx.quadraticCurveTo(hx, cy - 50, hx + 16, cy - 42);
    ctx.stroke();
    ctx.restore();

    // skull scale plates
    ctx.strokeStyle = 'rgba(40, 70, 20, 0.42)';
    ctx.lineWidth = 1.8;
    for (const dx of [-26, 0, 26]) {
      ctx.beginPath();
      ctx.arc(hx + dx, cy - 24, 11, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }

    // ---- mouth ----
    const jawY = cy + 16;
    const mg2 = ctx.createRadialGradient(hx, jawY + open * 0.4, 2, hx, jawY, 34);
    mg2.addColorStop(0, '#ff7a60');
    mg2.addColorStop(0.55, '#b8241a');
    mg2.addColorStop(1, '#43070a');
    ctx.fillStyle = mg2;
    ctx.beginPath();
    ctx.moveTo(hx - 38, jawY);
    ctx.quadraticCurveTo(hx, jawY + open, hx + 38, jawY);
    ctx.quadraticCurveTo(hx, jawY + open * 0.3, hx - 38, jawY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2a0604';
    ctx.lineWidth = 2;
    ctx.stroke();

    // acid glow deep in the throat after spitting
    if (this.spitFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.spitFlash * 2.6);
      ctx.fillStyle = '#c6ff4a';
      ctx.shadowColor = 'rgba(180, 255, 70, 0.9)';
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.ellipse(hx, jawY + open * 0.35, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // tongue
    const flick = this.lunge > 0 ? 1 : (Math.sin(t * 3) > 0.93 ? 0.55 : 0);
    if (flick > 0 && this.spitFlash <= 0) {
      const tl = 40 * flick;
      ctx.strokeStyle = '#e0446a';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx, jawY + 4);
      ctx.lineTo(hx, jawY + 4 + tl);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(hx, jawY + 4 + tl);
      ctx.lineTo(hx - 8, jawY + 12 + tl);
      ctx.moveTo(hx, jawY + 4 + tl);
      ctx.lineTo(hx + 8, jawY + 12 + tl);
      ctx.stroke();
    }

    // teeth
    ctx.fillStyle = '#fffdf4';
    ctx.strokeStyle = '#c9c2a8';
    ctx.lineWidth = 1;
    for (const dx of [-31, -23, -15, -7, 0, 7, 15, 23, 31]) {
      const th = Math.abs(dx) > 22 ? 12 : 9;
      ctx.beginPath();
      ctx.moveTo(hx + dx - 3.8, jawY);
      ctx.lineTo(hx + dx + 3.8, jawY);
      ctx.lineTo(hx + dx, jawY + th);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // fangs
    for (const dx of [-19, 19]) {
      ctx.beginPath();
      ctx.moveTo(hx + dx - 5, jawY - 1);
      ctx.lineTo(hx + dx + 5, jawY - 1);
      ctx.lineTo(hx + dx, jawY + 19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // ---- eyes: amber slits tracking the knight ----
    for (const ex of [-23, 23]) {
      const ey = cy - 16;
      ctx.fillStyle = '#16280b';
      ctx.beginPath();
      ctx.ellipse(hx + ex + look, ey, 13, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      const eg = ctx.createRadialGradient(hx + ex + look, ey, 1, hx + ex + look, ey, 10);
      eg.addColorStop(0, '#fff8b8');
      eg.addColorStop(0.5, '#ffc93c');
      eg.addColorStop(1, '#b96b00');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.ellipse(hx + ex + look, ey, 10, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#20100a';
      ctx.beginPath();
      ctx.ellipse(hx + ex + look * 1.6, ey, 2.2, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(hx + ex + look - 2.8, ey - 3, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // angry brows
    ctx.strokeStyle = '#22380f';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 40 + look, cy - 34);
    ctx.lineTo(hx - 11 + look, cy - 25);
    ctx.moveTo(hx + 40 + look, cy - 34);
    ctx.lineTo(hx + 11 + look, cy - 25);
    ctx.stroke();

    // nostrils
    ctx.fillStyle = '#16280b';
    for (const dx of [-10, 10]) {
      ctx.beginPath();
      ctx.ellipse(hx + dx, cy - 34, 2.2, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- crest / hood spikes ----
    const crest = ctx.createLinearGradient(0, cy - 80, 0, cy - 24);
    crest.addColorStop(0, '#5d9a30');
    crest.addColorStop(1, '#22380f');
    ctx.fillStyle = crest;
    ctx.strokeStyle = '#16280b';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      const bx = hx + i * 18;
      const hgt = 34 - Math.abs(i) * 7;
      ctx.beginPath();
      ctx.moveTo(bx - 9, cy - 42);
      ctx.quadraticCurveTo(bx, cy - 42 - hgt, bx + 9, cy - 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // hood membrane
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#7fbf4a';
    ctx.beginPath();
    ctx.moveTo(hx - 38, cy - 44);
    ctx.quadraticCurveTo(hx, cy - 68, hx + 38, cy - 44);
    ctx.quadraticCurveTo(hx, cy - 50, hx - 38, cy - 44);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // hit flash
    if (this.hitFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.8, this.hitFlash * 5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(hx, cy - 6, 52, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    this._drawPole(ctx);
  }

  _drawPole(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.20)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(this.coin.x + 3, this.coin.y + 14);
    ctx.lineTo(this.coin.x + 3, this.y);
    ctx.stroke();
    const pg = ctx.createLinearGradient(this.coin.x - 3, 0, this.coin.x + 3, 0);
    pg.addColorStop(0, '#4a3a1e');
    pg.addColorStop(0.45, '#8a6a38');
    pg.addColorStop(1, '#4a3a1e');
    ctx.strokeStyle = pg;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(this.coin.x, this.coin.y + 14);
    ctx.lineTo(this.coin.x, this.y);
    ctx.stroke();
    ctx.strokeStyle = '#b89b62';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(this.coin.x - 4, this.coin.y + 18 + i * 4);
      ctx.lineTo(this.coin.x + 4, this.coin.y + 18 + i * 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // the swallow effect, drawn in front of Sir Nova
  drawEat(ctx) {
    if (!this.eatAnim) return;
    const e = this.eatAnim;
    const k = Math.min(1, e.t / 0.8);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = '#7fbf4a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 14 + k * 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#24400f';
    ctx.beginPath();
    ctx.arc(e.x, e.y, 10 + k * 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
