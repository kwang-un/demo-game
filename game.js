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
  // Preload Anime Character Multi-Pose Sprites, Portraits & Stage Art
  // ============================================================
  const ASSETS = {
    stage: new Image(),
    sprites: {},
    portraits: {}
  };
  ASSETS.stage.src = "assets/stage_bg.jpg?v=5";
  const POSES = ["idle", "attack", "special", "jump", "hit"];
  for (const c of ROSTER) {
    ASSETS.sprites[c.id] = {};
    for (const pose of POSES) {
      const img = new Image();
      img.src = pose === "idle" ? `assets/${c.id}.png?v=5` : `assets/${c.id}_${pose}.png?v=5`;
      ASSETS.sprites[c.id][pose] = img;
    }

    const pt = new Image();
    pt.src = `assets/${c.id}_portrait.png?v=5`;
    ASSETS.portraits[c.id] = pt;
  }

  // ============================================================
  // State & Stage Coordinates (Virtual 1280 x 720 Arena)
  // ============================================================
  const STAGE_W = 1280;
  const STAGE_H = 720;
  const GROUND_Y = 636;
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
        <div class="char-dot" style="border-color:${c.hair};"><img src="assets/${c.id}_portrait.png?v=4" alt="${c.shortName}" /></div>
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
        <div class="char-dot" style="border-color:${c.hair};"><img src="assets/${c.id}_portrait.png?v=4" alt="${c.shortName}" /></div>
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
    p1AvatarEl.src = `assets/${p1.data.id}_portrait.png?v=4`;
    p2AvatarEl.src = `assets/${p2.data.id}_portrait.png?v=4`;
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
      range: 148,
      knockX: 210,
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
      range: 180,
      knockX: 410,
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
      range: 205,
      knockX: 440,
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
      range: 300,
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
    cutinCtx.strokeStyle = "rgba(255,255,255,0.4)";
    for (let i = 0; i < 16; i++) {
      const y = (i / 16) * h;
      cutinCtx.lineWidth = 2 + (i % 3);
      cutinCtx.beginPath();
      cutinCtx.moveTo(0, y);
      cutinCtx.lineTo(w, y - 16);
      cutinCtx.stroke();
    }

    const pt = ASSETS.portraits[charData.id];
    if (pt && pt.complete && pt.naturalWidth > 0) {
      cutinCtx.save();
      cutinCtx.shadowColor = charData.hair;
      cutinCtx.shadowBlur = 22;
      cutinCtx.drawImage(pt, (w - 180) * 0.5, 0, 180, 180);
      cutinCtx.restore();
    }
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
        x: fighter.x + fighter.facing * 78,
        y: fighter.y - 125,
        facing: fighter.facing,
        color: kind === "super" ? "#ffd447" : fighter.data.accent,
        radius: kind === "super" ? 165 : kind === "heavy" ? 112 : 84,
        life: kind === "super" ? 0.34 : 0.18,
        maxLife: kind === "super" ? 0.34 : 0.18
      });
    }
  }

  function spawnProjectile(owner, type, isSuper) {
    projectiles.push({
      owner,
      type,
      isSuper,
      x: owner.x + owner.facing * 78,
      y: owner.y - 132,
      vx: owner.facing * (isSuper ? 780 : 540),
      radius: isSuper ? 48 : 24,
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
        if (moveDir !== 0 && f.y >= GROUND_Y - 1 && Math.random() < 0.25) {
          particles.push({
            x: f.x - moveDir * 24,
            y: GROUND_Y - 6,
            vx: -moveDir * (40 + Math.random() * 60),
            vy: -20 - Math.random() * 35,
            r: 4 + Math.random() * 4,
            color: "rgba(255, 230, 245, 0.55)",
            life: 0.24,
            maxLife: 0.24
          });
        }
        if (ctrl.up && f.y >= GROUND_Y - 1) {
          f.vy = -f.data.jump;
          f.y = GROUND_Y - 2;
          spawnBurst(f.x, GROUND_Y - 4, "rgba(255,255,255,0.7)", 8, 130);
        }
        f.state = f.y < GROUND_Y - 1 ? "jump" : moveDir !== 0 ? "move" : "idle";
      }
    }

    const wasAir = f.y < GROUND_Y - 1;
    // Apply gravity & velocity
    f.vy += GRAVITY * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.state === "hitstun" || f.state === "attack" || f.state === "ko") {
      f.vx *= Math.pow(0.06, dt);
    }

    if (f.y >= GROUND_Y) {
      if (wasAir && f.vy > 220) {
        spawnBurst(f.x, GROUND_Y - 4, "rgba(255,235,245,0.65)", 10, 140);
      }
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
      const overlap = 104 - Math.abs(p1.x - p2.x);
      if (overlap > 0 && Math.abs(p1.y - p2.y) < 175) {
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
          Math.abs(pr.x - target.x) < pr.radius + 54 &&
          Math.abs(pr.y - (target.y - 132)) < pr.radius + 95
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
    if (ASSETS.stage.complete && ASSETS.stage.naturalWidth > 0) {
      ctx.drawImage(ASSETS.stage, 0, 0, STAGE_W, STAGE_H);
      // Slight contrast vignette at top for HUD readability
      const topGrad = ctx.createLinearGradient(0, 0, 0, 140);
      topGrad.addColorStop(0, "rgba(12, 6, 26, 0.55)");
      topGrad.addColorStop(1, "rgba(12, 6, 26, 0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, STAGE_W, 140);
    } else {
      ctx.fillStyle = "#1c1238";
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }

    // Drifting sakura petals
    for (const p of petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = "rgba(255, 198, 228, 0.85)";
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawAnimeFighter(f) {
    const d = f.data;
    const poseMap = ASSETS.sprites[d.id];
    const targetH = 278;

    // Ground shadow
    const airScale = Math.max(0.45, 1 - (GROUND_Y - f.y) / 480);
    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 6, 56 * airScale, 13 * airScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!poseMap) return;

    // Select active action pose sprite
    let poseKey = "idle";
    if (f.state === "hitstun" || f.state === "ko") {
      poseKey = "hit";
    } else if (f.state === "attack" && f.attack) {
      if (f.stateTime < f.attack.startup * 0.7) {
        poseKey = "idle";
      } else if (f.attack.kind === "special" || f.attack.kind === "super") {
        poseKey = "special";
      } else {
        poseKey = "attack";
      }
    } else if (f.state === "jump") {
      poseKey = "jump";
    } else if (f.state === "win") {
      poseKey = "special";
    }

    const sprite = (poseMap[poseKey] && poseMap[poseKey].complete && poseMap[poseKey].naturalWidth > 0)
      ? poseMap[poseKey]
      : poseMap.idle;
    if (!sprite || !sprite.complete || sprite.naturalWidth === 0) return;

    const targetW = targetH * (sprite.naturalWidth / sprite.naturalHeight);
    const breath = f.state === "idle" ? Math.sin(worldTime * 5.2 + f.side) * 0.022 : 0;
    const runBounce = f.state === "move" ? Math.abs(Math.sin(worldTime * 14)) * -14 : 0;
    const runTilt = f.state === "move" ? 0.09 + Math.sin(worldTime * 14) * 0.04 : 0;
    const winBounce = f.state === "win" ? Math.abs(Math.sin(worldTime * 7)) * -16 : 0;

    let lungeX = 0;
    let rot = runTilt;
    let sx = 1 - breath * 0.6;
    let sy = 1 + breath;

    if (f.state === "attack" && f.attack) {
      const total = f.attack.startup + f.attack.active + f.attack.recovery;
      const prog = Math.min(1, f.stateTime / total);
      const strike = Math.sin(prog * Math.PI);
      if (f.stateTime < f.attack.startup * 0.7) {
        // Anticipation wind-up
        lungeX = -14;
        rot = -0.08;
        sx = 0.94;
        sy = 1.04;
      } else {
        // Impact snap
        lungeX = strike * (f.attack.isSuper ? 64 : f.attack.heavy ? 42 : 26);
        rot = strike * 0.08;
        sx = 1 + strike * 0.08;
        sy = 1 - strike * 0.04;
      }
    } else if (f.state === "hitstun") {
      rot = -0.14;
      lungeX = -16 + Math.sin(worldTime * 55) * 4;
    } else if (f.state === "guard") {
      sx = 0.96;
      sy = 0.93;
      rot = -0.06;
    } else if (f.state === "ko") {
      rot = -1.25;
    }

    // Motion-blur afterimages during Heavy / Special / Super / Move
    if (f.state === "attack" && f.attack && (f.attack.heavy || f.attack.isSuper)) {
      for (let g = 1; g <= 2; g++) {
        ctx.save();
        ctx.translate(f.x + f.facing * (lungeX - g * 24), f.y + runBounce);
        ctx.scale(f.facing * sx, sy);
        ctx.rotate(rot);
        ctx.globalAlpha = 0.34 / g;
        ctx.filter = "brightness(1.45) saturate(1.6)";
        ctx.drawImage(sprite, -targetW * 0.5, -targetH, targetW, targetH);
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(f.x + f.facing * lungeX, f.y + runBounce + winBounce);
    ctx.scale(f.facing * sx, sy);
    ctx.rotate(rot);

    // Aura when SP is MAX or during Super/Special
    if (f.sp >= 100 || (f.state === "attack" && f.attack && (f.attack.isSuper || f.attack.kind === "special"))) {
      ctx.shadowColor = f.state === "attack" && f.attack.isSuper ? "#ffd447" : d.hair;
      ctx.shadowBlur = 26;
    } else if (f.state === "hitstun") {
      ctx.filter = "brightness(1.55) sepia(0.45) hue-rotate(-30deg)";
    }

    ctx.drawImage(sprite, -targetW * 0.5, -targetH, targetW, targetH);
    ctx.filter = "none";
    ctx.shadowBlur = 0;

    // Guard Magic Shield
    if (f.state === "guard") {
      ctx.strokeStyle = "#67e8f9";
      ctx.fillStyle = "rgba(103, 232, 249, 0.24)";
      ctx.shadowColor = "#67e8f9";
      ctx.shadowBlur = 18;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(58, -135, 24, 96, 0, 0, Math.PI * 2);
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
