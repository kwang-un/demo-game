(() => {
  // ============================================================
  // Character Roster (4 Anime Heroines)
  // ============================================================
  const ROSTER = [
    {
      id: "hana",
      name: "하나 (HANA)",
      shortName: "HANA",
      title: "벚꽃 블레이드",
      icon: "🌸",
      hair: "#ff6ea9",
      hairDark: "#d43b7d",
      eye: "#ff2e86",
      outfit: "#2b2142",
      accent: "#ff99c8",
      skin: "#ffe4d6",
      hairStyle: "twintails",
      weapon: "katana",
      speed: 355,
      jump: 640,
      specialType: "dashSlash",
      specialName: "체리 대시",
      superName: "벚꽃 일섬 (SAKURA FLASH)",
      quote: "벚꽃이 지기 전에 승부는 이미 끝났어!"
    },
    {
      id: "sera",
      name: "세라 (SERA)",
      shortName: "SERA",
      title: "아스트랄 메이지",
      icon: "✦",
      hair: "#56ccf2",
      hairDark: "#2489c7",
      eye: "#00b4ff",
      outfit: "#1e2952",
      accent: "#9bf6ff",
      skin: "#ffe9de",
      hairStyle: "long",
      weapon: "staff",
      speed: 315,
      jump: 620,
      specialType: "starOrb",
      specialName: "스타 슈팅",
      superName: "스타라이트 노바 (STARLIGHT NOVA)",
      quote: "별빛의 인도는 절대 빗나가지 않아."
    },
    {
      id: "yuna",
      name: "유나 (YUNA)",
      shortName: "YUNA",
      title: "썬더 스트라이커",
      icon: "⚡",
      hair: "#ffd15c",
      hairDark: "#d9921e",
      eye: "#ff8c00",
      outfit: "#26324d",
      accent: "#ffe066",
      skin: "#ffe2cf",
      hairStyle: "ponytail",
      weapon: "gauntlet",
      speed: 370,
      jump: 670,
      specialType: "thunderUpper",
      specialName: "라이트닝 어퍼",
      superName: "썬더 브레이크 (THUNDER BREAK)",
      quote: "짜릿했지? 다음엔 더 빠르게 가줄게!"
    },
    {
      id: "kuro",
      name: "쿠로 (KURO)",
      shortName: "KURO",
      title: "섀도우 리퍼",
      icon: "☾",
      hair: "#9b6bff",
      hairDark: "#5e35b1",
      eye: "#ff3366",
      outfit: "#1c162b",
      accent: "#ff4d6d",
      skin: "#fce6ec",
      hairStyle: "bob",
      weapon: "scythe",
      speed: 340,
      jump: 650,
      specialType: "crescentWave",
      specialName: "문라이트 웨이브",
      superName: "이클립스 리퍼 (ECLIPSE REAPER)",
      quote: "그림자 속에서 피어나는 승리가 가장 아름다워."
    }
  ];

  // ============================================================
  // DOM References
  // ============================================================
  const canvas = document.getElementById("battle-canvas");
  const ctx = canvas.getContext("2d");
  const cutinCanvas = document.getElementById("cutin-canvas");
  const cutinCtx = cutinCanvas.getContext("2d");

  const battleHud = document.getElementById("battle-hud");
  const touchPad = document.getElementById("touch-pad");
  const selectOverlay = document.getElementById("select-overlay");
  const resultOverlay = document.getElementById("result-overlay");

  const p1Grid = document.getElementById("p1-grid");
  const p2Grid = document.getElementById("p2-grid");
  const p2SideTag = document.getElementById("p2-side-tag");
  const diffWrap = document.getElementById("diff-wrap");

  const modeCpuBtn = document.getElementById("mode-cpu");
  const mode2pBtn = document.getElementById("mode-2p");
  const diffBtns = Array.from(document.querySelectorAll(".diff-btn"));
  const fightBtn = document.getElementById("fight-btn");
  const rematchBtn = document.getElementById("rematch-btn");
  const toSelectBtn = document.getElementById("to-select-btn");
  const muteBtn = document.getElementById("mute-btn");
  const menuBtn = document.getElementById("menu-btn");

  const p1NameEl = document.getElementById("p1-name");
  const p2NameEl = document.getElementById("p2-name");
  const p1AvatarEl = document.getElementById("p1-avatar");
  const p2AvatarEl = document.getElementById("p2-avatar");
  const p1RingEl = document.getElementById("p1-ring");
  const p2RingEl = document.getElementById("p2-ring");
  const p1HpEl = document.getElementById("p1-hp");
  const p2HpEl = document.getElementById("p2-hp");
  const p1HpLagEl = document.getElementById("p1-hp-lag");
  const p2HpLagEl = document.getElementById("p2-hp-lag");
  const p1SpEl = document.getElementById("p1-sp");
  const p2SpEl = document.getElementById("p2-sp");
  const p1SpLbl = document.getElementById("p1-sp-label");
  const p2SpLbl = document.getElementById("p2-sp-label");
  const p1RoundsEl = document.getElementById("p1-rounds");
  const p2RoundsEl = document.getElementById("p2-rounds");

  const roundLabelEl = document.getElementById("round-label");
  const timerValEl = document.getElementById("timer-val");
  const announceEl = document.getElementById("announce");
  const cutinEl = document.getElementById("cutin");
  const cutinSkillEl = document.getElementById("cutin-skill");

  const p1ComboBox = document.getElementById("p1-combo");
  const p1ComboNum = document.getElementById("p1-combo-num");
  const p2ComboBox = document.getElementById("p2-combo");
  const p2ComboNum = document.getElementById("p2-combo-num");

  const winnerTitleEl = document.getElementById("winner-title");
  const winnerQuoteEl = document.getElementById("winner-quote");

  // ============================================================
  // Web Audio Synthesizer (Crisp Anime Fighter SFX)
  // ============================================================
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

  function playSfx(kind) {
    if (muted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.connect(g);
    g.connect(audioCtx.destination);

    if (kind === "swing") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (kind === "hitLight") {
      osc.type = "square";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.1);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === "hitHeavy") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
      g.gain.setValueAtTime(0.13, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (kind === "guard") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.1);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === "special") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.18);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (kind === "super") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(1040, now + 0.35);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      osc.start(now);
      osc.stop(now + 0.38);
    } else if (kind === "ko") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.55);
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.55);
    }
  }

  // ============================================================
  // State & Stage Coordinates (Virtual 1280 x 720 Arena)
  // ============================================================
  const STAGE_W = 1280;
  const STAGE_H = 720;
  const GROUND_Y = 588;
  const GRAVITY = 1650;

  let gameMode = "cpu"; // cpu | 2p
  let difficulty = "normal"; // easy | normal | hard
  let p1Pick = 0;
  let p2Pick = 1;

  let matchState = "select"; // select | intro | fighting | roundOver | matchOver
  let roundNum = 1;
  let roundTimer = 99;
  let stateTimer = 0;
  let hitStop = 0;
  let shakeTime = 0;
  let shakePower = 0;
  let cutinTimer = 0;
  let worldTime = 0;

  let p1 = null;
  let p2 = null;
  let projectiles = [];
  let particles = [];
  let slashEffects = [];
  let floatTexts = [];
  let petals = [];

  for (let i = 0; i < 42; i++) {
    petals.push({
      x: Math.random() * STAGE_W,
      y: Math.random() * STAGE_H,
      vx: -18 - Math.random() * 28,
      vy: 22 + Math.random() * 34,
      r: 3 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 3
    });
  }

  // ============================================================
  // Character Select UI
  // ============================================================
  function renderRosterGrids() {
    p1Grid.innerHTML = "";
    p2Grid.innerHTML = "";

    ROSTER.forEach((c, idx) => {
      const btn1 = document.createElement("button");
      btn1.type = "button";
      btn1.className = `char-card${p1Pick === idx ? " selected-p1" : ""}`;
      btn1.innerHTML = `
        <div class="char-dot" style="background:${c.hair};">${c.icon}</div>
        <div class="char-meta">
          <strong>${c.name}</strong>
          <span>${c.title}</span>
        </div>`;
      btn1.addEventListener("click", () => {
        ensureAudio();
        p1Pick = idx;
        playSfx("guard");
        renderRosterGrids();
      });
      p1Grid.appendChild(btn1);

      const btn2 = document.createElement("button");
      btn2.type = "button";
      btn2.className = `char-card${p2Pick === idx ? " selected-p2" : ""}`;
      btn2.innerHTML = `
        <div class="char-dot" style="background:${c.hair};">${c.icon}</div>
        <div class="char-meta">
          <strong>${c.name}</strong>
          <span>${c.title}</span>
        </div>`;
      btn2.addEventListener("click", () => {
        ensureAudio();
        p2Pick = idx;
        playSfx("guard");
        renderRosterGrids();
      });
      p2Grid.appendChild(btn2);
    });
  }

  modeCpuBtn.addEventListener("click", () => {
    gameMode = "cpu";
    modeCpuBtn.classList.add("active");
    mode2pBtn.classList.remove("active");
    diffWrap.classList.remove("hidden");
    p2SideTag.textContent = "CPU SELECT";
  });

  mode2pBtn.addEventListener("click", () => {
    gameMode = "2p";
    mode2pBtn.classList.add("active");
    modeCpuBtn.classList.remove("active");
    diffWrap.classList.add("hidden");
    p2SideTag.textContent = "2P SELECT";
  });

  diffBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      difficulty = btn.dataset.diff;
      diffBtns.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  renderRosterGrids();

  // ============================================================
  // Fighter Entity Factory
  // ============================================================
  function createFighter(charData, side) {
    return {
      data: charData,
      side, // 1 or 2
      x: side === 1 ? 330 : STAGE_W - 330,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      facing: side === 1 ? 1 : -1,
      hp: 1000,
      maxHp: 1000,
      sp: 25,
      roundsWon: 0,
      state: "idle", // idle | move | jump | guard | attack | hitstun | ko | win
      stateTime: 0,
      attack: null,
      attackHitDone: false,
      comboCount: 0,
      comboTimer: 0,
      specialCooldown: 0,
      aiThinkTimer: 0.25,
      aiAction: "approach",
      invuln: 0
    };
  }

  function startMatch() {
    ensureAudio();
    p1 = createFighter(ROSTER[p1Pick], 1);
    p2 = createFighter(ROSTER[p2Pick], 2);
    roundNum = 1;

    p1NameEl.textContent = p1.data.shortName;
    p2NameEl.textContent = p2.data.shortName;
    p1AvatarEl.textContent = p1.data.icon;
    p2AvatarEl.textContent = p2.data.icon;
    p1RingEl.style.borderColor = p1.data.hair;
    p2RingEl.style.borderColor = p2.data.hair;

    selectOverlay.classList.remove("visible");
    resultOverlay.classList.remove("visible");
    battleHud.classList.remove("hidden");
    touchPad.classList.remove("hidden");

    startRound();
  }

  function startRound() {
    p1.x = 340;
    p1.y = GROUND_Y;
    p1.vx = 0;
    p1.vy = 0;
    p1.facing = 1;
    p1.hp = p1.maxHp;
    p1.state = "idle";
    p1.attack = null;
    p1.comboCount = 0;
    p1.invuln = 0;

    p2.x = STAGE_W - 340;
    p2.y = GROUND_Y;
    p2.vx = 0;
    p2.vy = 0;
    p2.facing = -1;
    p2.hp = p2.maxHp;
    p2.state = "idle";
    p2.attack = null;
    p2.comboCount = 0;
    p2.invuln = 0;

    projectiles = [];
    slashEffects = [];
    floatTexts = [];
    roundTimer = 99;
    matchState = "intro";
    stateTimer = 1.65;

    roundLabelEl.textContent = `ROUND ${roundNum}`;
    showAnnounce(`ROUND ${roundNum}`);
    playSfx("special");
    updateHud();
  }

  function showAnnounce(text) {
    announceEl.textContent = text;
    announceEl.classList.remove("hidden");
  }

  function hideAnnounce() {
    announceEl.classList.add("hidden");
  }

  // ============================================================
  // Combat Moves & Ultimate Cut-In
  // ============================================================
  const MOVES = {
    light: {
      startup: 0.08,
      active: 0.1,
      recovery: 0.14,
      damage: 58,
      chip: 8,
      range: 108,
      knockX: 190,
      knockY: -120,
      stun: 0.28,
      spGain: 12,
      heavy: false
    },
    heavy: {
      startup: 0.15,
      active: 0.12,
      recovery: 0.24,
      damage: 112,
      chip: 18,
      range: 132,
      knockX: 390,
      knockY: -340,
      stun: 0.44,
      spGain: 18,
      heavy: true
    },
    special: {
      startup: 0.16,
      active: 0.16,
      recovery: 0.28,
      damage: 125,
      chip: 24,
      range: 155,
      knockX: 430,
      knockY: -380,
      stun: 0.48,
      spGain: 16,
      heavy: true
    },
    super: {
      startup: 0.18,
      active: 0.28,
      recovery: 0.32,
      damage: 255,
      chip: 55,
      range: 260,
      knockX: 560,
      knockY: -470,
      stun: 0.65,
      spGain: 0,
      heavy: true,
      isSuper: true
    }
  };

  function drawCutinPortrait(charData) {
    const w = cutinCanvas.width;
    const h = cutinCanvas.height;
    cutinCtx.clearRect(0, 0, w, h);

    // Speed lines
    cutinCtx.strokeStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 16; i++) {
      const y = (i / 16) * h;
      cutinCtx.lineWidth = 2 + (i % 3);
      cutinCtx.beginPath();
      cutinCtx.moveTo(0, y);
      cutinCtx.lineTo(w, y - 14);
      cutinCtx.stroke();
    }

    // Back hair
    cutinCtx.fillStyle = charData.hairDark;
    cutinCtx.beginPath();
    cutinCtx.arc(120, 96, 62, 0, Math.PI * 2);
    cutinCtx.fill();

    // Neck & Shoulders
    cutinCtx.fillStyle = charData.outfit;
    cutinCtx.beginPath();
    cutinCtx.ellipse(120, 174, 62, 34, 0, Math.PI, Math.PI * 2);
    cutinCtx.fill();

    // Face
    cutinCtx.fillStyle = charData.skin;
    cutinCtx.beginPath();
    cutinCtx.ellipse(120, 98, 42, 46, 0, 0, Math.PI * 2);
    cutinCtx.fill();

    // Fierce Anime Eyes
    for (const ex of [102, 138]) {
      cutinCtx.fillStyle = "#ffffff";
      cutinCtx.beginPath();
      cutinCtx.ellipse(ex, 100, 12, 13, 0, 0, Math.PI * 2);
      cutinCtx.fill();

      cutinCtx.fillStyle = charData.eye;
      cutinCtx.beginPath();
      cutinCtx.ellipse(ex, 101, 8, 10, 0, 0, Math.PI * 2);
      cutinCtx.fill();

      cutinCtx.fillStyle = "#ffffff";
      cutinCtx.beginPath();
      cutinCtx.arc(ex - 3, 96, 3.2, 0, Math.PI * 2);
      cutinCtx.fill();
    }

    // Determined eyebrows + shout mouth
    cutinCtx.strokeStyle = charData.hairDark;
    cutinCtx.lineWidth = 3.5;
    cutinCtx.beginPath();
    cutinCtx.moveTo(88, 82);
    cutinCtx.lineTo(114, 88);
    cutinCtx.moveTo(152, 82);
    cutinCtx.lineTo(126, 88);
    cutinCtx.stroke();

    cutinCtx.fillStyle = "#ff6b8b";
    cutinCtx.beginPath();
    cutinCtx.ellipse(120, 124, 9, 7, 0, 0, Math.PI * 2);
    cutinCtx.fill();

    // Front bangs
    cutinCtx.fillStyle = charData.hair;
    cutinCtx.beginPath();
    cutinCtx.moveTo(72, 92);
    cutinCtx.quadraticCurveTo(85, 42, 120, 40);
    cutinCtx.quadraticCurveTo(158, 42, 168, 92);
    cutinCtx.lineTo(150, 74);
    cutinCtx.lineTo(136, 92);
    cutinCtx.lineTo(120, 70);
    cutinCtx.lineTo(104, 92);
    cutinCtx.lineTo(90, 74);
    cutinCtx.closePath();
    cutinCtx.fill();
  }

  function triggerAttack(fighter, kind) {
    if (fighter.state === "hitstun" || fighter.state === "ko" || fighter.state === "attack") return;
    if (kind === "special" && fighter.specialCooldown > 0) return;
    if (kind === "super" && fighter.sp < 100) return;

    const move = MOVES[kind];
    fighter.state = "attack";
    fighter.stateTime = 0;
    fighter.attack = { kind, ...move };
    fighter.attackHitDone = false;

    if (kind === "special") {
      fighter.specialCooldown = 1.25;
      playSfx("special");
      const st = fighter.data.specialType;
      if (st === "dashSlash") {
        fighter.vx = fighter.facing * 640;
      } else if (st === "thunderUpper") {
        fighter.vx = fighter.facing * 260;
        fighter.vy = -560;
      } else if (st === "starOrb" || st === "crescentWave") {
        spawnProjectile(fighter, st, false);
        fighter.attackHitDone = true; // Projectile handles hit
      }
    } else if (kind === "super") {
      fighter.sp = 0;
      fighter.invuln = 0.7;
      cutinSkillEl.textContent = fighter.data.superName;
      drawCutinPortrait(fighter.data);
      cutinEl.classList.remove("hidden");
      cutinTimer = 0.78;
      hitStop = 0.75;
      playSfx("super");

      if (fighter.data.specialType === "starOrb" || fighter.data.specialType === "crescentWave") {
        spawnProjectile(fighter, fighter.data.specialType, true);
      } else {
        fighter.vx = fighter.facing * 720;
      }
    } else {
      playSfx("swing");
      fighter.vx = fighter.facing * (kind === "heavy" ? 210 : 110);
    }

    // Visual slash arc
    if (kind !== "special" || fighter.data.specialType === "dashSlash" || fighter.data.specialType === "thunderUpper") {
      slashEffects.push({
        x: fighter.x + fighter.facing * 56,
        y: fighter.y - 68,
        facing: fighter.facing,
        color: kind === "super" ? "#ffd447" : fighter.data.accent,
        radius: kind === "super" ? 135 : kind === "heavy" ? 86 : 64,
        life: kind === "super" ? 0.32 : 0.16,
        maxLife: kind === "super" ? 0.32 : 0.16
      });
    }
  }

  function spawnProjectile(owner, type, isSuper) {
    projectiles.push({
      owner,
      type,
      isSuper,
      x: owner.x + owner.facing * 54,
      y: owner.y - 72,
      vx: owner.facing * (isSuper ? 780 : 540),
      radius: isSuper ? 44 : 22,
      damage: isSuper ? 245 : 95,
      chip: isSuper ? 45 : 18,
      color: owner.data.accent,
      core: owner.data.hair,
      life: 2.2
    });
  }

  function spawnBurst(x, y, color, count = 16, speed = 280) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.9) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 4.5,
        color,
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5
      });
    }
  }

  function addFloatText(x, y, text, color) {
    floatTexts.push({ x, y, text, color, life: 0.75, maxLife: 0.75 });
  }

  function applyHit(attacker, defender, opts) {
    if (defender.invuln > 0 || defender.state === "ko") return;

    const blocked =
      defender.state === "guard" &&
      Math.sign(attacker.x - defender.x) === defender.facing;

    const hx = (attacker.x + defender.x) * 0.5;
    const hy = defender.y - 74;

    if (blocked) {
      const dmg = opts.chip || 12;
      defender.hp = Math.max(1, defender.hp - dmg);
      defender.vx = attacker.facing * 180;
      defender.sp = Math.min(100, defender.sp + 7);
      attacker.sp = Math.min(100, attacker.sp + 5);
      spawnBurst(hx, hy, "#67e8f9", 12, 220);
      addFloatText(defender.x, defender.y - 135, "GUARD!", "#67e8f9");
      playSfx("guard");
      hitStop = 0.04;
      return;
    }

    const isCounter = defender.state === "attack";
    const dmg = Math.round(opts.damage * (isCounter ? 1.18 : 1));
    defender.hp = Math.max(0, defender.hp - dmg);
    defender.vx = attacker.facing * (opts.knockX || 260);
    defender.vy = opts.knockY || -180;
    defender.state = "hitstun";
    defender.stateTime = opts.stun || 0.32;
    defender.attack = null;

    attacker.sp = Math.min(100, attacker.sp + (opts.spGain || 12));
    defender.sp = Math.min(100, defender.sp + 9);

    attacker.comboCount++;
    attacker.comboTimer = 1.6;

    spawnBurst(hx, hy, opts.isSuper ? "#ffd447" : attacker.data.hair, opts.heavy ? 24 : 14, opts.heavy ? 380 : 250);
    addFloatText(
      defender.x,
      defender.y - 140,
      isCounter ? `COUNTER! -${dmg}` : `-${dmg}`,
      opts.isSuper ? "#ffd447" : isCounter ? "#ff6b6b" : "#ffffff"
    );

    playSfx(opts.heavy ? "hitHeavy" : "hitLight");
    hitStop = opts.isSuper ? 0.14 : opts.heavy ? 0.08 : 0.035;
    shakeTime = opts.isSuper ? 0.35 : opts.heavy ? 0.18 : 0.08;
    shakePower = opts.isSuper ? 14 : opts.heavy ? 8 : 4;

    if (defender.hp <= 0) {
      defender.state = "ko";
      defender.vx = attacker.facing * 420;
      defender.vy = -420;
      endRound(attacker);
    }
  }

  function endRound(winner) {
    if (matchState !== "fighting") return;
    matchState = "roundOver";
    stateTimer = 2.4;
    playSfx("ko");
    hitStop = 0.22;
    shakeTime = 0.4;
    shakePower = 14;

    if (winner) {
      winner.roundsWon++;
      winner.state = "win";
      const isPerfect = winner.hp === winner.maxHp;
      showAnnounce(isPerfect ? "PERFECT K.O.!" : "K.O.!");
    } else {
      showAnnounce("DRAW!");
    }
    updateHud();
  }

  // ============================================================
  // Input Handling (Keyboard + Touch)
  // ============================================================
  const keys = new Set();
  const touchState = { left: false, right: false, up: false, down: false, light: false, heavy: false, special: false, super: false };

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys.add(e.code);

    if (matchState === "select" && e.code === "Enter") {
      startMatch();
      return;
    }
    if (matchState !== "fighting") return;

    // 1P Attacks
    if (e.code === "KeyJ" || (gameMode === "cpu" && e.code === "KeyZ")) triggerAttack(p1, "light");
    if (e.code === "KeyK" || (gameMode === "cpu" && e.code === "KeyX")) triggerAttack(p1, "heavy");
    if (e.code === "KeyL" || (gameMode === "cpu" && e.code === "KeyC")) triggerAttack(p1, "special");
    if (e.code === "KeyU" || e.code === "Space" || (gameMode === "cpu" && e.code === "KeyV")) triggerAttack(p1, "super");

    // 2P Attacks (local 2P mode)
    if (gameMode === "2p") {
      if (e.code === "Numpad1" || e.code === "Comma") triggerAttack(p2, "light");
      if (e.code === "Numpad2" || e.code === "Period") triggerAttack(p2, "heavy");
      if (e.code === "Numpad3" || e.code === "Slash") triggerAttack(p2, "special");
      if (e.code === "Numpad0" || e.code === "Semicolon") triggerAttack(p2, "super");
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  // Touch buttons
  touchPad.querySelectorAll(".t-btn").forEach((btn) => {
    const act = btn.dataset.act;
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      ensureAudio();
      touchState[act] = true;
      if (matchState === "fighting" && ["light", "heavy", "special", "super"].includes(act)) {
        triggerAttack(p1, act);
      }
    });
    const off = () => { touchState[act] = false; };
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointerleave", off);
    btn.addEventListener("pointercancel", off);
  });

  function readHumanControl(side) {
    if (side === 1) {
      const left = keys.has("KeyA") || (gameMode === "cpu" && keys.has("ArrowLeft")) || touchState.left;
      const right = keys.has("KeyD") || (gameMode === "cpu" && keys.has("ArrowRight")) || touchState.right;
      const up = keys.has("KeyW") || (gameMode === "cpu" && keys.has("ArrowUp")) || touchState.up;
      const down = keys.has("KeyS") || (gameMode === "cpu" && keys.has("ArrowDown")) || touchState.down;
      return { left, right, up, down };
    }
    return {
      left: keys.has("ArrowLeft"),
      right: keys.has("ArrowRight"),
      up: keys.has("ArrowUp"),
      down: keys.has("ArrowDown")
    };
  }

  // ============================================================
  // CPU AI Controller
  // ============================================================
  function runCpuAI(ai, foe, dt) {
    const ctrl = { left: false, right: false, up: false, down: false };
    if (ai.state === "hitstun" || ai.state === "ko" || ai.state === "attack") return ctrl;

    const dist = Math.abs(foe.x - ai.x);
    const dir = Math.sign(foe.x - ai.x) || -1;

    const aggro = difficulty === "hard" ? 0.85 : difficulty === "normal" ? 0.58 : 0.34;
    const guardChance = difficulty === "hard" ? 0.72 : difficulty === "normal" ? 0.45 : 0.2;

    // React to incoming attack or projectile
    const incomingProj = projectiles.some(
      (pr) => pr.owner === foe && Math.abs(pr.x - ai.x) < 210
    );
    if ((foe.state === "attack" && dist < 175) || incomingProj) {
      if (Math.random() < guardChance) {
        ctrl.down = true;
        return ctrl;
      }
    }

    ai.aiThinkTimer -= dt;
    if (ai.aiThinkTimer <= 0) {
      ai.aiThinkTimer = difficulty === "hard" ? 0.14 : difficulty === "normal" ? 0.26 : 0.42;
      const r = Math.random();
      if (ai.sp >= 100 && dist < 340 && r < aggro) {
        triggerAttack(ai, "super");
        return ctrl;
      }
      if (dist < 115) {
        if (r < aggro * 0.55) triggerAttack(ai, "light");
        else if (r < aggro) triggerAttack(ai, "heavy");
        else if (r < aggro + 0.18 && ai.specialCooldown <= 0) triggerAttack(ai, "special");
        else ai.aiAction = "retreat";
      } else if (dist < 340 && ai.specialCooldown <= 0 && r < aggro * 0.45) {
        triggerAttack(ai, "special");
      } else if (r < 0.72) {
        ai.aiAction = "approach";
      } else if (r < 0.88) {
        ai.aiAction = "jump";
      } else {
        ai.aiAction = "retreat";
      }
    }

    if (ai.aiAction === "approach" && dist > 86) {
      if (dir < 0) ctrl.left = true;
      else ctrl.right = true;
    } else if (ai.aiAction === "retreat" && dist < 240) {
      if (dir < 0) ctrl.right = true;
      else ctrl.left = true;
    } else if (ai.aiAction === "jump") {
      ctrl.up = true;
      if (dir < 0) ctrl.left = true;
      else ctrl.right = true;
      ai.aiAction = "approach";
    }
    return ctrl;
  }

  // ============================================================
  // Fighter Physics & State Update
  // ============================================================
  function updateFighter(f, foe, dt, ctrl) {
    if (f.specialCooldown > 0) f.specialCooldown = Math.max(0, f.specialCooldown - dt);
    if (f.invuln > 0) f.invuln = Math.max(0, f.invuln - dt);
    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) f.comboCount = 0;
    }

    if (f.state === "hitstun") {
      f.stateTime -= dt;
      if (f.stateTime <= 0 && f.y >= GROUND_Y - 1) {
        f.state = "idle";
      }
    } else if (f.state === "attack" && f.attack) {
      f.stateTime += dt;
      const m = f.attack;
      if (!f.attackHitDone && f.stateTime >= m.startup && f.stateTime <= m.startup + m.active) {
        const dx = (foe.x - f.x) * f.facing;
        const dy = Math.abs(foe.y - f.y);
        if (dx > -20 && dx <= m.range && dy < 115) {
          f.attackHitDone = true;
          applyHit(f, foe, m);
        }
      }
      if (f.stateTime >= m.startup + m.active + m.recovery) {
        f.attack = null;
        f.state = f.y < GROUND_Y ? "jump" : "idle";
      }
    } else if (f.state !== "ko" && f.state !== "win") {
      // Auto-face opponent
      f.facing = foe.x >= f.x ? 1 : -1;

      if (ctrl.down && f.y >= GROUND_Y - 1) {
        f.state = "guard";
        f.vx *= 0.72;
      } else {
        let moveDir = 0;
        if (ctrl.left) moveDir -= 1;
        if (ctrl.right) moveDir += 1;

        f.vx = moveDir * f.data.speed;
        if (ctrl.up && f.y >= GROUND_Y - 1) {
          f.vy = -f.data.jump;
          f.y = GROUND_Y - 2;
        }
        f.state = f.y < GROUND_Y - 1 ? "jump" : moveDir !== 0 ? "move" : "idle";
      }
    }

    // Apply gravity & velocity
    f.vy += GRAVITY * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.state === "hitstun" || f.state === "attack" || f.state === "ko") {
      f.vx *= Math.pow(0.06, dt);
    }

    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
    }

    f.x = Math.max(76, Math.min(STAGE_W - 76, f.x));
  }

  function update(dt) {
    worldTime += dt;

    // Drifting sakura petals
    for (const p of petals) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      if (p.y > STAGE_H + 10) { p.y = -10; p.x = Math.random() * STAGE_W; }
      if (p.x < -10) { p.x = STAGE_W + 10; }
    }

    if (cutinTimer > 0) {
      cutinTimer -= dt;
      if (cutinTimer <= 0) cutinEl.classList.add("hidden");
    }

    if (hitStop > 0) {
      hitStop -= dt;
      return;
    }

    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

    if (matchState === "intro") {
      stateTimer -= dt;
      if (stateTimer <= 0.55 && announceEl.textContent !== "FIGHT!") {
        showAnnounce("FIGHT!");
        playSfx("hitHeavy");
      }
      if (stateTimer <= 0) {
        hideAnnounce();
        matchState = "fighting";
      }
    } else if (matchState === "fighting") {
      roundTimer = Math.max(0, roundTimer - dt);
      if (roundTimer <= 0) {
        if (p1.hp > p2.hp) endRound(p1);
        else if (p2.hp > p1.hp) endRound(p2);
        else endRound(null);
      }

      const c1 = readHumanControl(1);
      const c2 = gameMode === "cpu" ? runCpuAI(p2, p1, dt) : readHumanControl(2);

      updateFighter(p1, p2, dt, c1);
      updateFighter(p2, p1, dt, c2);

      // Pushbox separation
      const overlap = 74 - Math.abs(p1.x - p2.x);
      if (overlap > 0 && Math.abs(p1.y - p2.y) < 105) {
        const push = overlap * 0.5;
        if (p1.x < p2.x) {
          p1.x -= push;
          p2.x += push;
        } else {
          p1.x += push;
          p2.x -= push;
        }
      }

      // Projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        pr.x += pr.vx * dt;
        pr.life -= dt;
        const target = pr.owner === p1 ? p2 : p1;
        if (
          Math.abs(pr.x - target.x) < pr.radius + 34 &&
          Math.abs(pr.y - (target.y - 72)) < pr.radius + 54
        ) {
          applyHit(pr.owner, target, {
            damage: pr.damage,
            chip: pr.chip,
            knockX: pr.isSuper ? 520 : 320,
            knockY: pr.isSuper ? -420 : -240,
            stun: pr.isSuper ? 0.6 : 0.38,
            spGain: pr.isSuper ? 0 : 12,
            heavy: true,
            isSuper: pr.isSuper
          });
          projectiles.splice(i, 1);
          continue;
        }
        if (pr.life <= 0 || pr.x < -80 || pr.x > STAGE_W + 80) {
          projectiles.splice(i, 1);
        }
      }
    } else if (matchState === "roundOver") {
      // Keep gravity settling KO pose
      updateFighter(p1, p2, dt, { left: false, right: false, up: false, down: false });
      updateFighter(p2, p1, dt, { left: false, right: false, up: false, down: false });
      stateTimer -= dt;
      if (stateTimer <= 0) {
        if (p1.roundsWon >= 2 || p2.roundsWon >= 2) {
          matchState = "matchOver";
          hideAnnounce();
          const winner = p1.roundsWon >= 2 ? p1 : p2;
          winnerTitleEl.textContent = `${winner.data.name} WINS!`;
          winnerQuoteEl.textContent = `"${winner.data.quote}"`;
          resultOverlay.classList.add("visible");
        } else {
          roundNum++;
          startRound();
        }
      }
    }

    // Particles, slashes, floating texts
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.93;
      p.vy *= 0.93;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = slashEffects.length - 1; i >= 0; i--) {
      slashEffects[i].life -= dt;
      if (slashEffects[i].life <= 0) slashEffects.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const t = floatTexts[i];
      t.y -= 48 * dt;
      t.life -= dt;
      if (t.life <= 0) floatTexts.splice(i, 1);
    }

    if (p1 && p2) updateHud();
  }

  function updateHud() {
    const hp1Pct = `${(p1.hp / p1.maxHp) * 100}%`;
    const hp2Pct = `${(p2.hp / p2.maxHp) * 100}%`;
    p1HpEl.style.width = hp1Pct;
    p1HpLagEl.style.width = hp1Pct;
    p2HpEl.style.width = hp2Pct;
    p2HpLagEl.style.width = hp2Pct;

    p1SpEl.style.width = `${Math.floor(p1.sp)}%`;
    p2SpEl.style.width = `${Math.floor(p2.sp)}%`;
    p1SpLbl.textContent = p1.sp >= 100 ? "MAX!" : `${Math.floor(p1.sp)}%`;
    p2SpLbl.textContent = p2.sp >= 100 ? "MAX!" : `${Math.floor(p2.sp)}%`;

    timerValEl.textContent = String(Math.ceil(roundTimer)).padStart(2, "0");

    Array.from(p1RoundsEl.children).forEach((d, i) => d.classList.toggle("won", i < p1.roundsWon));
    Array.from(p2RoundsEl.children).forEach((d, i) => d.classList.toggle("won", i < p2.roundsWon));

    if (p1.comboCount >= 2) {
      p1ComboBox.classList.remove("hidden");
      p1ComboNum.textContent = String(p1.comboCount);
    } else {
      p1ComboBox.classList.add("hidden");
    }

    if (p2.comboCount >= 2) {
      p2ComboBox.classList.remove("hidden");
      p2ComboNum.textContent = String(p2.comboCount);
    } else {
      p2ComboBox.classList.add("hidden");
    }
  }

  // ============================================================
  // Anime Stage & Character Renderer
  // ============================================================
  function drawStage() {
    // Twilight anime sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, "#1c1238");
    sky.addColorStop(0.55, "#4c2262");
    sky.addColorStop(1, "#ff7aa8");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, STAGE_W, GROUND_Y);

    // Big glowing anime moon
    ctx.save();
    ctx.shadowColor = "#ffd8ec";
    ctx.shadowBlur = 45;
    ctx.fillStyle = "#fff3fa";
    ctx.beginPath();
    ctx.arc(STAGE_W * 0.5, 200, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Distant skyline silhouettes
    ctx.fillStyle = "rgba(28, 16, 52, 0.72)";
    const buildings = [
      [0, 360, 120], [110, 310, 90], [190, 380, 130], [310, 290, 100],
      [400, 350, 110], [820, 340, 120], [930, 280, 105], [1030, 350, 130], [1150, 300, 140]
    ];
    for (const [bx, by, bw] of buildings) {
      ctx.fillRect(bx, by, bw, GROUND_Y - by);
    }

    // Shrine Torii Gate silhouette in center background
    ctx.fillStyle = "rgba(42, 16, 54, 0.85)";
    ctx.fillRect(540, 310, 20, GROUND_Y - 310);
    ctx.fillRect(720, 310, 20, GROUND_Y - 310);
    ctx.fillRect(505, 302, 270, 20);
    ctx.fillRect(525, 348, 230, 14);

    // Glowing arena floor
    const floorGrad = ctx.createLinearGradient(0, GROUND_Y, 0, STAGE_H);
    floorGrad.addColorStop(0, "#2f1e4c");
    floorGrad.addColorStop(1, "#140b24");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, GROUND_Y, STAGE_W, STAGE_H - GROUND_Y);

    // Neon floor line & perspective grid
    ctx.strokeStyle = "rgba(255, 130, 195, 0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(STAGE_W, GROUND_Y);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 130, 195, 0.14)";
    ctx.lineWidth = 1.5;
    for (let x = -200; x <= STAGE_W + 200; x += 120) {
      ctx.beginPath();
      ctx.moveTo(STAGE_W / 2 + (x - STAGE_W / 2) * 0.55, GROUND_Y);
      ctx.lineTo(x, STAGE_H);
      ctx.stroke();
    }

    // Sakura petals
    for (const p of petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = "rgba(255, 190, 222, 0.78)";
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawAnimeFighter(f) {
    const d = f.data;
    const bob = f.state === "idle" ? Math.sin(worldTime * 6 + f.side) * 3 : 0;
    const stride = f.state === "move" ? Math.sin(worldTime * 15) * 11 : 0;
    const lean =
      f.state === "attack" ? 0.16 :
      f.state === "hitstun" ? -0.22 :
      f.state === "ko" ? -1.25 :
      f.state === "move" ? 0.08 : 0;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 6, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(f.x, f.y + bob);
    ctx.scale(f.facing, 1);
    ctx.rotate(lean);

    // Back hair / Twin-tails / Ponytail
    const hairWave = Math.sin(worldTime * 8 + f.side) * 6;
    ctx.fillStyle = d.hairDark;
    if (d.hairStyle === "twintails") {
      ctx.beginPath();
      ctx.moveTo(-18, -112);
      ctx.quadraticCurveTo(-48, -88 + hairWave, -36, -42 + hairWave);
      ctx.quadraticCurveTo(-24, -68, -12, -98);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(14, -112);
      ctx.quadraticCurveTo(36, -86 - hairWave, 28, -46 - hairWave);
      ctx.quadraticCurveTo(18, -72, 10, -98);
      ctx.fill();
    } else if (d.hairStyle === "long") {
      ctx.beginPath();
      ctx.moveTo(-22, -114);
      ctx.quadraticCurveTo(-34, -64 + hairWave, -24, -26 + hairWave);
      ctx.lineTo(14, -30 + hairWave);
      ctx.quadraticCurveTo(24, -72, 16, -114);
      ctx.fill();
    } else if (d.hairStyle === "ponytail") {
      ctx.beginPath();
      ctx.moveTo(-14, -120);
      ctx.quadraticCurveTo(-52, -108 + hairWave, -44, -60 + hairWave);
      ctx.quadraticCurveTo(-26, -80, -10, -108);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(-2, -102, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legs + Knee-high socks + Shoes
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    // Back leg
    ctx.strokeStyle = d.skin;
    ctx.beginPath();
    ctx.moveTo(-8, -44);
    ctx.lineTo(-10 - stride, -20);
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-10 - stride, -20);
    ctx.lineTo(-12 - stride, -4);
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = d.skin;
    ctx.beginPath();
    ctx.moveTo(8, -44);
    ctx.lineTo(10 + stride, -20);
    ctx.stroke();
    ctx.strokeStyle = d.outfit;
    ctx.beginPath();
    ctx.moveTo(10 + stride, -20);
    ctx.lineTo(12 + stride, -4);
    ctx.stroke();

    // Pleated Anime Skirt
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-16, -64);
    ctx.lineTo(16, -64);
    ctx.lineTo(26, -38);
    ctx.lineTo(-26, -38);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = d.outfit;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Torso / Blazer
    ctx.fillStyle = d.outfit;
    ctx.beginPath();
    ctx.roundRect(-15, -94, 30, 34, 8);
    ctx.fill();

    // Ribbon / Bow on chest
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(4, -84, 5, 0, Math.PI * 2);
    ctx.fill();

    // Head (Anime proportions)
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(2, -112, 22, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    if (f.state === "hitstun" || f.state === "ko") {
      ctx.strokeStyle = "#3a2233";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(4, -116); ctx.lineTo(12, -112); ctx.lineTo(4, -108);
      ctx.stroke();
    } else if (f.state === "win") {
      ctx.strokeStyle = "#3a2233";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(9, -111, 6, Math.PI, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(10, -111, 6.2, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.eye;
      ctx.beginPath();
      ctx.ellipse(11, -110, 4.2, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(9, -113, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Blush
    ctx.fillStyle = "rgba(255, 110, 150, 0.35)";
    ctx.beginPath();
    ctx.ellipse(13, -102, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Front Hair Bangs
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(0, -116, 23, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(16, -114);
    ctx.lineTo(10, -120);
    ctx.lineTo(4, -112);
    ctx.lineTo(-4, -120);
    ctx.lineTo(-12, -110);
    ctx.closePath();
    ctx.fill();

    // Attack Arm & Weapon
    const armReach = f.state === "attack" ? 32 : 12;
    ctx.strokeStyle = d.skin;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(6, -84);
    ctx.lineTo(18 + armReach, -78 - (f.state === "attack" ? 6 : 0));
    ctx.stroke();

    // Weapon drawing
    ctx.save();
    ctx.translate(18 + armReach, -78 - (f.state === "attack" ? 6 : 0));
    if (d.weapon === "katana") {
      ctx.rotate(f.state === "attack" ? 0.35 : -0.65);
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(52, -10);
      ctx.stroke();
      ctx.strokeStyle = d.hair;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-6, 1);
      ctx.lineTo(6, -1);
      ctx.stroke();
    } else if (d.weapon === "staff") {
      ctx.rotate(f.state === "attack" ? 0.25 : -0.4);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-16, 16);
      ctx.lineTo(36, -34);
      ctx.stroke();
      ctx.fillStyle = d.accent;
      ctx.shadowColor = d.accent;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(38, -36, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.weapon === "gauntlet") {
      ctx.fillStyle = d.accent;
      ctx.shadowColor = d.accent;
      ctx.shadowBlur = f.state === "attack" ? 18 : 6;
      ctx.beginPath();
      ctx.arc(4, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.weapon === "scythe") {
      ctx.rotate(f.state === "attack" ? 0.55 : -0.45);
      ctx.strokeStyle = "#312e81";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-22, 22);
      ctx.lineTo(38, -36);
      ctx.stroke();
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(30, -24, 24, -Math.PI * 0.75, Math.PI * 0.15);
      ctx.stroke();
    }
    ctx.restore();

    // Guard Magic Shield
    if (f.state === "guard") {
      ctx.strokeStyle = "#67e8f9";
      ctx.fillStyle = "rgba(103, 232, 249, 0.22)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(26, -74, 16, 54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function render() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.floor(window.innerWidth * dpr);
    const ch = Math.floor(window.innerHeight * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#120c1f";
    ctx.fillRect(0, 0, cw, ch);

    // Letterbox-free cover/fit scaling to virtual 1280x720
    const scale = Math.min(cw / STAGE_W, ch / STAGE_H);
    const offsetX = (cw - STAGE_W * scale) * 0.5;
    const offsetY = (ch - STAGE_H * scale) * 0.5;

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    if (shakeTime > 0) {
      const mag = shakePower * (shakeTime / 0.35);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawStage();

    if (p1 && p2) {
      drawAnimeFighter(p1);
      drawAnimeFighter(p2);
    }

    // Slash Arcs
    for (const s of slashEffects) {
      const a = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.scale(s.facing, 1);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = a;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 14 * a;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, -Math.PI * 0.65, Math.PI * 0.55);
      ctx.stroke();
      ctx.restore();
    }

    // Projectiles
    for (const pr of projectiles) {
      ctx.save();
      ctx.shadowColor = pr.color;
      ctx.shadowBlur = pr.isSuper ? 30 : 18;
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating Callout Texts
    ctx.textAlign = "center";
    for (const t of floatTexts) {
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = "900 24px Segoe UI, sans-serif";
      ctx.fillStyle = "#000000";
      ctx.fillText(t.text, t.x + 2, t.y + 2);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  // ============================================================
  // Buttons & Main Loop
  // ============================================================
  fightBtn.addEventListener("click", startMatch);
  rematchBtn.addEventListener("click", startMatch);
  toSelectBtn.addEventListener("click", () => {
    matchState = "select";
    resultOverlay.classList.remove("visible");
    battleHud.classList.add("hidden");
    touchPad.classList.add("hidden");
    selectOverlay.classList.add("visible");
  });
  menuBtn.addEventListener("click", () => {
    matchState = "select";
    hideAnnounce();
    battleHud.classList.add("hidden");
    touchPad.classList.add("hidden");
    resultOverlay.classList.remove("visible");
    selectOverlay.classList.add("visible");
  });
  muteBtn.addEventListener("click", () => {
    ensureAudio();
    muted = !muted;
    muteBtn.textContent = muted ? "OFF" : "SFX";
  });

  let lastTs = performance.now();
  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
  }

  requestAnimationFrame(loop);
})();
