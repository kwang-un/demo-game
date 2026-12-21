(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const comboEl = document.getElementById("combo");
  const pulseFillEl = document.getElementById("pulse-fill");
  const pulseBtn = document.getElementById("pulse-btn");
  const muteBtn = document.getElementById("mute-btn");
  const pauseBtn = document.getElementById("pause-btn");

  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlaySubtitle = document.getElementById("overlay-subtitle");
  const finalStats = document.getElementById("final-stats");
  const finalScoreEl = document.getElementById("final-score");
  const finalBestEl = document.getElementById("final-best");
  const finalComboEl = document.getElementById("final-combo");
  const startBtn = document.getElementById("start-btn");

  const STORAGE_KEY = "neon_drift_best_v1";
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Sound synthesizer (Web Audio API, no external files needed)
  let audioCtx = null;
  let muted = false;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function playTone(freq, duration, type = "sine", gainVal = 0.08, endFreq = null) {
    if (muted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  // Game state
  let running = false;
  let paused = false;
  let score = 0;
  let best = Number(localStorage.getItem(STORAGE_KEY) || 0);
  let combo = 1;
  let maxCombo = 1;
  let comboTimer = 0;
  let pulseCharge = 0;
  let elapsed = 0;
  let shakeTime = 0;
  let shakeStrength = 0;
  let lastTime = 0;

  bestEl.textContent = String(best);

  const keys = new Set();
  const pointer = { active: false, x: 0, y: 0 };

  const player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 14,
    angle: -Math.PI / 2,
    shield: false,
    invuln: 0,
    trail: []
  };

  let stars = [];
  let orbs = [];
  let hazards = [];
  let shields = [];
  let particles = [];
  let shockwaves = [];

  let orbSpawnTimer = 0;
  let hazardSpawnTimer = 0;
  let shieldSpawnTimer = 10;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = Math.max(320, Math.floor(rect.width));
    height = Math.max(320, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (stars.length === 0) {
      initStars();
    }
    if (!running) {
      player.x = width / 2;
      player.y = height / 2;
    } else {
      player.x = Math.min(Math.max(player.radius, player.x), width - player.radius);
      player.y = Math.min(Math.max(player.radius, player.y), height - player.radius);
    }
  }

  function initStars() {
    stars = [];
    const count = 85;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.6 + 0.4,
        speed: Math.random() * 24 + 8,
        alpha: Math.random() * 0.6 + 0.2
      });
    }
  }

  function resetGame() {
    score = 0;
    combo = 1;
    maxCombo = 1;
    comboTimer = 0;
    pulseCharge = 35;
    elapsed = 0;
    shakeTime = 0;
    paused = false;

    player.x = width / 2;
    player.y = height / 2;
    player.vx = 0;
    player.vy = 0;
    player.shield = false;
    player.invuln = 1.2;
    player.trail = [];

    orbs = [];
    hazards = [];
    shields = [];
    particles = [];
    shockwaves = [];

    orbSpawnTimer = 0.2;
    hazardSpawnTimer = 0.8;
    shieldSpawnTimer = 12;

    for (let i = 0; i < 4; i++) {
      spawnOrb();
    }
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = String(Math.floor(score));
    bestEl.textContent = String(best);
    comboEl.textContent = `x${combo}`;
    pulseFillEl.style.width = `${Math.min(100, Math.floor(pulseCharge))}%`;
    pulseBtn.disabled = !running || paused || pulseCharge < 100;
    pauseBtn.textContent = paused ? "RESUME" : "PAUSE";
  }

  function spawnBurst(x, y, color, count = 14, speed = 170) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        r: Math.random() * 3 + 1.5,
        color
      });
    }
  }

  function spawnOrb() {
    const pad = 36;
    let x = pad + Math.random() * (width - pad * 2);
    let y = pad + Math.random() * (height - pad * 2);
    const dx = x - player.x;
    const dy = y - player.y;
    if (Math.hypot(dx, dy) < 80) {
      x = (x + width * 0.4) % (width - pad * 2) + pad;
    }
    orbs.push({
      x,
      y,
      r: 9,
      phase: Math.random() * Math.PI * 2
    });
  }

  function spawnShield() {
    const pad = 44;
    shields.push({
      x: pad + Math.random() * (width - pad * 2),
      y: pad + Math.random() * (height - pad * 2),
      r: 12,
      life: 10
    });
  }

  function spawnHazard() {
    const side = Math.floor(Math.random() * 4);
    const r = 12 + Math.random() * 14;
    let x = 0;
    let y = 0;
    if (side === 0) {
      x = Math.random() * width;
      y = -r - 10;
    } else if (side === 1) {
      x = width + r + 10;
      y = Math.random() * height;
    } else if (side === 2) {
      x = Math.random() * width;
      y = height + r + 10;
    } else {
      x = -r - 10;
      y = Math.random() * height;
    }

    const difficulty = 1 + Math.min(elapsed / 40, 2.2);
    const targetX = player.x + (Math.random() - 0.5) * 220;
    const targetY = player.y + (Math.random() - 0.5) * 220;
    const angle = Math.atan2(targetY - y, targetX - x);
    const speed = (105 + Math.random() * 95) * difficulty;

    const vertices = [];
    const sides = 6 + Math.floor(Math.random() * 4);
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const jitter = 0.78 + Math.random() * 0.38;
      vertices.push({ a, d: r * jitter });
    }

    hazards.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 3.5,
      vertices
    });
  }

  function triggerPulseNova() {
    if (!running || paused || pulseCharge < 100) return;
    pulseCharge = 0;
    const blastRadius = Math.min(width, height) * 0.42;
    shockwaves.push({
      x: player.x,
      y: player.y,
      r: 16,
      maxR: blastRadius,
      alpha: 1
    });

    let cleared = 0;
    hazards = hazards.filter((h) => {
      const dist = Math.hypot(h.x - player.x, h.y - player.y);
      if (dist <= blastRadius + h.r) {
        cleared++;
        spawnBurst(h.x, h.y, "#ff3b8d", 14, 200);
        return false;
      }
      return true;
    });

    if (cleared > 0) {
      score += cleared * 25 * combo;
      if (score > best) {
        best = Math.floor(score);
        localStorage.setItem(STORAGE_KEY, String(best));
      }
    }

    shakeTime = 0.28;
    shakeStrength = 8;
    playTone(220, 0.35, "sawtooth", 0.1, 55);
    playTone(540, 0.22, "triangle", 0.08, 120);
    updateHud();
  }

  function startGame() {
    ensureAudio();
    resetGame();
    running = true;
    overlay.classList.remove("visible");
    finalStats.classList.add("hidden");
    playTone(440, 0.14, "triangle", 0.08, 660);
    updateHud();
  }

  function gameOver() {
    running = false;
    paused = false;
    if (score > best) {
      best = Math.floor(score);
      localStorage.setItem(STORAGE_KEY, String(best));
    }
    spawnBurst(player.x, player.y, "#38f2e6", 28, 240);
    spawnBurst(player.x, player.y, "#ff3b8d", 20, 190);
    shakeTime = 0.35;
    shakeStrength = 12;
    playTone(180, 0.4, "sawtooth", 0.11, 45);

    overlayTitle.textContent = "GAME OVER";
    overlaySubtitle.textContent = "다시 도전해서 최고 기록을 경신해 보세요!";
    finalScoreEl.textContent = String(Math.floor(score));
    finalBestEl.textContent = String(best);
    finalComboEl.textContent = `x${maxCombo}`;
    finalStats.classList.remove("hidden");
    startBtn.textContent = "PLAY AGAIN";
    overlay.classList.add("visible");
    updateHud();
  }

  function togglePause() {
    if (!running) return;
    paused = !paused;
    updateHud();
  }

  function update(dt) {
    // Background stars
    for (const s of stars) {
      s.y += s.speed * dt;
      if (s.y > height + 4) {
        s.y = -4;
        s.x = Math.random() * width;
      }
    }

    if (!running || paused) return;

    elapsed += dt;
    score += dt * 5;
    if (score > best) {
      best = Math.floor(score);
    }

    if (player.invuln > 0) {
      player.invuln = Math.max(0, player.invuln - dt);
    }

    if (combo > 1) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 1;
      }
    }

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
    }

    // Player movement
    const accel = 1800;
    const maxSpeed = 360;
    let ix = 0;
    let iy = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) ix -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) ix += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) iy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) iy += 1;

    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      player.vx += (ix / len) * accel * dt;
      player.vy += (iy / len) * accel * dt;
    } else if (pointer.active) {
      const dx = pointer.x - player.x;
      const dy = pointer.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const pull = Math.min(1, dist / 90);
        player.vx += (dx / dist) * accel * pull * dt;
        player.vy += (dy / dist) * accel * pull * dt;
      }
    }

    const damping = Math.pow(0.08, dt);
    player.vx *= damping;
    player.vy *= damping;

    const spd = Math.hypot(player.vx, player.vy);
    if (spd > maxSpeed) {
      player.vx = (player.vx / spd) * maxSpeed;
      player.vy = (player.vy / spd) * maxSpeed;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    if (spd > 15) {
      player.angle = Math.atan2(player.vy, player.vx);
    }

    player.x = Math.min(Math.max(player.radius, player.x), width - player.radius);
    player.y = Math.min(Math.max(player.radius, player.y), height - player.radius);

    player.trail.push({ x: player.x, y: player.y });
    if (player.trail.length > 14) player.trail.shift();

    // Spawners
    orbSpawnTimer -= dt;
    if (orbSpawnTimer <= 0 && orbs.length < 7) {
      spawnOrb();
      orbSpawnTimer = 1.45;
    }

    hazardSpawnTimer -= dt;
    if (hazardSpawnTimer <= 0) {
      spawnHazard();
      const baseInterval = Math.max(0.32, 1.15 - elapsed * 0.015);
      hazardSpawnTimer = baseInterval;
    }

    shieldSpawnTimer -= dt;
    if (shieldSpawnTimer <= 0 && !player.shield && shields.length === 0) {
      spawnShield();
      shieldSpawnTimer = 18 + Math.random() * 8;
    }

    // Orbs collision
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      o.phase += dt * 4;
      const dist = Math.hypot(player.x - o.x, player.y - o.y);
      if (dist < player.radius + o.r + 4) {
        orbs.splice(i, 1);
        combo = Math.min(12, combo + 1);
        maxCombo = Math.max(maxCombo, combo);
        comboTimer = 3.8;
        score += 15 * combo;
        pulseCharge = Math.min(100, pulseCharge + 18);
        spawnBurst(o.x, o.y, "#38f2e6", 12, 150);
        playTone(460 + combo * 45, 0.12, "sine", 0.08, 720 + combo * 50);
      }
    }

    // Shields collision
    for (let i = shields.length - 1; i >= 0; i--) {
      const s = shields[i];
      s.life -= dt;
      if (s.life <= 0) {
        shields.splice(i, 1);
        continue;
      }
      if (Math.hypot(player.x - s.x, player.y - s.y) < player.radius + s.r + 4) {
        shields.splice(i, 1);
        player.shield = true;
        spawnBurst(s.x, s.y, "#ffd166", 16, 160);
        playTone(520, 0.18, "triangle", 0.09, 880);
      }
    }

    // Hazards update and collision
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.rot += h.rotSpeed * dt;

      if (
        h.x < -h.r - 80 ||
        h.x > width + h.r + 80 ||
        h.y < -h.r - 80 ||
        h.y > height + h.r + 80
      ) {
        hazards.splice(i, 1);
        continue;
      }

      const dist = Math.hypot(player.x - h.x, player.y - h.y);
      if (dist < player.radius + h.r * 0.82 && player.invuln <= 0) {
        if (player.shield) {
          player.shield = false;
          player.invuln = 1.1;
          hazards.splice(i, 1);
          spawnBurst(h.x, h.y, "#ffd166", 20, 210);
          shakeTime = 0.22;
          shakeStrength = 7;
          playTone(300, 0.2, "square", 0.08, 120);
        } else {
          gameOver();
          return;
        }
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 9);
      sw.alpha -= dt * 2.2;
      if (sw.alpha <= 0) shockwaves.splice(i, 1);
    }

    updateHud();
  }

  function draw() {
    ctx.save();
    ctx.clearRect(0, 0, width, height);

    if (shakeTime > 0) {
      const mag = shakeStrength * (shakeTime / 0.35);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Subtle grid
    ctx.strokeStyle = "rgba(56, 242, 230, 0.04)";
    ctx.lineWidth = 1;
    const gridSize = 48;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Stars
    for (const s of stars) {
      ctx.fillStyle = `rgba(210, 235, 255, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shockwaves
    for (const sw of shockwaves) {
      ctx.strokeStyle = `rgba(56, 242, 230, ${Math.max(0, sw.alpha)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Orbs
    for (const o of orbs) {
      const pulse = Math.sin(o.phase) * 2.2;
      ctx.save();
      ctx.shadowColor = "#38f2e6";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#38f2e6";
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r + pulse * 0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(o.x, o.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shields
    for (const s of shields) {
      ctx.save();
      ctx.shadowColor = "#ffd166";
      ctx.shadowBlur = 16;
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 209, 102, 0.22)";
      ctx.fill();
      ctx.restore();
    }

    // Hazards
    for (const h of hazards) {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.rot);
      ctx.shadowColor = "#ff3b8d";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "rgba(255, 59, 141, 0.22)";
      ctx.strokeStyle = "#ff3b8d";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      h.vertices.forEach((v, idx) => {
        const px = Math.cos(v.a) * v.d;
        const py = Math.sin(v.a) * v.d;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Player trail
    if (player.trail.length > 1) {
      for (let i = 0; i < player.trail.length - 1; i++) {
        const t = i / player.trail.length;
        ctx.strokeStyle = `rgba(56, 242, 230, ${t * 0.45})`;
        ctx.lineWidth = t * 8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(player.trail[i].x, player.trail[i].y);
        ctx.lineTo(player.trail[i + 1].x, player.trail[i + 1].y);
        ctx.stroke();
      }
    }

    // Player ship
    if (running || overlayTitle.textContent === "NEON DRIFT") {
      const blink = player.invuln > 0 && Math.floor(player.invuln * 14) % 2 === 0;
      if (!blink) {
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(player.angle);
        ctx.shadowColor = "#38f2e6";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#e8ffff";
        ctx.strokeStyle = "#38f2e6";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-12, -10);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-12, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (player.shield) {
        ctx.save();
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2.2;
        ctx.shadowColor = "#ffd166";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Particles
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Pause banner
    if (running && paused) {
      ctx.fillStyle = "rgba(4, 7, 16, 0.55)";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#eef6ff";
      ctx.font = "800 32px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", width / 2, height / 2);
      ctx.fillStyle = "#93a8c7";
      ctx.font = "500 14px Segoe UI, sans-serif";
      ctx.fillText("P 키 또는 RESUME 버튼으로 계속하기", width / 2, height / 2 + 30);
    }

    ctx.restore();
  }

  function loop(ts) {
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Events
  window.addEventListener("resize", resize);

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
    if (e.code === "Space") {
      if (!running) startGame();
      else triggerPulseNova();
    }
    if (e.code === "KeyP") {
      togglePause();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  function updatePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = clientX - rect.left;
    pointer.y = clientY - rect.top;
  }

  canvas.addEventListener("pointerdown", (e) => {
    ensureAudio();
    pointer.active = true;
    updatePointer(e.clientX, e.clientY);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (pointer.active) {
      updatePointer(e.clientX, e.clientY);
    }
  });

  window.addEventListener("pointerup", () => {
    pointer.active = false;
  });

  startBtn.addEventListener("click", startGame);
  pulseBtn.addEventListener("click", triggerPulseNova);
  pauseBtn.addEventListener("click", togglePause);
  muteBtn.addEventListener("click", () => {
    ensureAudio();
    muted = !muted;
    muteBtn.textContent = muted ? "SFX OFF" : "SFX ON";
  });

  resize();
  requestAnimationFrame(loop);
})();
