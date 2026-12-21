import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ============================================================
// DOM References
// ============================================================
const canvas = document.getElementById("race-canvas");
const minimapCanvas = document.getElementById("minimap");
const minimapCtx = minimapCanvas.getContext("2d");

const posVal = document.getElementById("pos-val");
const lapVal = document.getElementById("lap-val");
const timeVal = document.getElementById("time-val");
const bestVal = document.getElementById("best-val");
const gearVal = document.getElementById("gear-val");
const speedVal = document.getElementById("speed-val");
const ersFill = document.getElementById("ers-fill");
const drsTag = document.getElementById("drs-tag");
const rpmLedsWrap = document.getElementById("rpm-leds");

const startLightsEl = document.getElementById("start-lights");
const lightPods = Array.from(startLightsEl.querySelectorAll(".light-pod"));
const bannerMsg = document.getElementById("banner-msg");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlaySub = document.getElementById("overlay-sub");
const resultGrid = document.getElementById("result-grid");
const resPos = document.getElementById("res-pos");
const resTotal = document.getElementById("res-total");
const resBest = document.getElementById("res-best");
const startBtn = document.getElementById("start-btn");

const camBtn = document.getElementById("cam-btn");
const muteBtn = document.getElementById("mute-btn");
const restartBtn = document.getElementById("restart-btn");

// Build 15 F1 RPM LEDs
const rpmLeds = [];
for (let i = 0; i < 15; i++) {
  const d = document.createElement("div");
  d.className = "rpm-led";
  rpmLedsWrap.appendChild(d);
  rpmLeds.push(d);
}

// ============================================================
// Constants & Storage
// ============================================================
const TOTAL_LAPS = 3;
const ROAD_HALF_WIDTH = 11.5;
const KERB_WIDTH = 1.6;
const WALL_OFFSET = 16.2;
const STORAGE_BEST_LAP = "apex_f1_best_lap_v1";

let savedBestLap = Number(localStorage.getItem(STORAGE_BEST_LAP) || 0);
if (savedBestLap > 0) {
  bestVal.textContent = formatTime(savedBestLap);
}

function formatTime(sec) {
  if (!sec || !Number.isFinite(sec)) return "--:--.---";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 1000);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

// ============================================================
// Web Audio F1 Engine & Race SFX
// ============================================================
let audioCtx = null;
let engineOsc1 = null;
let engineOsc2 = null;
let engineGain = null;
let muted = false;

function initAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audioCtx = new Ctx();

  engineOsc1 = audioCtx.createOscillator();
  engineOsc2 = audioCtx.createOscillator();
  const filter = audioCtx.createBiquadFilter();
  engineGain = audioCtx.createGain();

  engineOsc1.type = "sawtooth";
  engineOsc2.type = "triangle";
  engineOsc1.frequency.value = 110;
  engineOsc2.frequency.value = 220;

  filter.type = "lowpass";
  filter.frequency.value = 900;

  engineGain.gain.value = 0.0001;

  engineOsc1.connect(filter);
  engineOsc2.connect(filter);
  filter.connect(engineGain);
  engineGain.connect(audioCtx.destination);

  engineOsc1.start();
  engineOsc2.start();
}

function updateEngineAudio(rpmRatio, active, drsActive) {
  if (!audioCtx || !engineGain) return;
  const now = audioCtx.currentTime;
  if (muted || !active) {
    engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
    return;
  }
  const baseFreq = 95 + rpmRatio * 290 + (drsActive ? 35 : 0);
  engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
  engineOsc2.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.04);
  const vol = 0.032 + rpmRatio * 0.035;
  engineGain.gain.setTargetAtTime(vol, now, 0.05);
}

function playBeep(freq, dur = 0.14, gainVal = 0.08) {
  if (muted || !audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(gainVal, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  g.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + dur);
}

// ============================================================
// Three.js Scene Setup
// ============================================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x78b4e6);
scene.fog = new THREE.FogExp2(0x88bde8, 0.00145);

const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.4, 1400);

// Lighting
const hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x2d4a28, 0.95);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
sunLight.position.set(160, 240, 120);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 750;
const d = 290;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Ground Plane
const groundMat = new THREE.MeshLambertMaterial({ color: 0x2d6a36 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.08;
ground.receiveShadow = true;
scene.add(ground);

// ============================================================
// Circuit Spline & Geometry Generation
// ============================================================
const controlPoints = [
  new THREE.Vector3(0, 0, 115),
  new THREE.Vector3(0, 0, -25),
  new THREE.Vector3(0, 0, -175),
  new THREE.Vector3(52, 0, -250),
  new THREE.Vector3(145, 0, -262),
  new THREE.Vector3(222, 0, -205),
  new THREE.Vector3(240, 0, -118),
  new THREE.Vector3(172, 0, -52),
  new THREE.Vector3(228, 0, 42),
  new THREE.Vector3(250, 0, 148),
  new THREE.Vector3(188, 0, 230),
  new THREE.Vector3(96, 0, 218),
  new THREE.Vector3(42, 0, 174)
];

const circuitCurve = new THREE.CatmullRomCurve3(controlPoints, true, "catmullrom", 0.45);
const TRACK_SAMPLES = 420;
const trackSamples = [];

{
  const pts = circuitCurve.getSpacedPoints(TRACK_SAMPLES);
  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const pos = pts[i];
    const next = pts[(i + 1) % TRACK_SAMPLES];
    const prev = pts[(i - 1 + TRACK_SAMPLES) % TRACK_SAMPLES];
    const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
    const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    trackSamples.push({ pos, tangent, right, u: i / TRACK_SAMPLES });
  }
}

function createAsphaltTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#262930";
  g.fillRect(0, 0, 256, 256);

  // Grain
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 32 + Math.floor(Math.random() * 22);
    g.fillStyle = `rgb(${v},${v},${v + 3})`;
    g.fillRect(x, y, 2, 2);
  }

  // White edge lines
  g.fillStyle = "#e8ecf2";
  g.fillRect(10, 0, 6, 256);
  g.fillRect(240, 0, 6, 256);

  // Subtle racing line rubber marks
  g.fillStyle = "rgba(14, 16, 20, 0.25)";
  g.fillRect(85, 0, 26, 256);
  g.fillRect(145, 0, 26, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 95);
  tex.anisotropy = 8;
  return tex;
}

function createKerbTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#e10600";
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#f7f9fc";
  g.fillRect(0, 64, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 180);
  tex.anisotropy = 4;
  return tex;
}

function buildRibbon(innerOffset, outerOffset, y, material, uvLengthScale = 1) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= TRACK_SAMPLES; i++) {
    const s = trackSamples[i % TRACK_SAMPLES];
    const pL = s.pos.clone().addScaledVector(s.right, innerOffset);
    const pR = s.pos.clone().addScaledVector(s.right, outerOffset);
    positions.push(pL.x, y, pL.z, pR.x, y, pR.z);
    const v = (i / TRACK_SAMPLES) * uvLengthScale;
    uvs.push(0, v, 1, v);
  }

  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

// Road + Kerbs + Runoff
const roadMat = new THREE.MeshStandardMaterial({
  map: createAsphaltTexture(),
  roughness: 0.85,
  metalness: 0.05
});
scene.add(buildRibbon(-ROAD_HALF_WIDTH, ROAD_HALF_WIDTH, 0.01, roadMat, 1));

const kerbMat = new THREE.MeshStandardMaterial({
  map: createKerbTexture(),
  roughness: 0.7
});
scene.add(buildRibbon(-ROAD_HALF_WIDTH - KERB_WIDTH, -ROAD_HALF_WIDTH, 0.025, kerbMat, 1));
scene.add(buildRibbon(ROAD_HALF_WIDTH, ROAD_HALF_WIDTH + KERB_WIDTH, 0.025, kerbMat, 1));

// Gravel / Asphalt Runoff
const runoffMat = new THREE.MeshLambertMaterial({ color: 0x3b444f });
scene.add(buildRibbon(-WALL_OFFSET - 1.2, -ROAD_HALF_WIDTH - KERB_WIDTH, -0.01, runoffMat, 1));
scene.add(buildRibbon(ROAD_HALF_WIDTH + KERB_WIDTH, WALL_OFFSET + 1.2, -0.01, runoffMat, 1));

// Barriers (left & right walls)
function buildBarrierWall(offset) {
  const positions = [];
  const indices = [];
  const h = 1.35;
  for (let i = 0; i <= TRACK_SAMPLES; i++) {
    const s = trackSamples[i % TRACK_SAMPLES];
    const p = s.pos.clone().addScaledVector(s.right, offset);
    positions.push(p.x, 0, p.z, p.x, h, p.z);
  }
  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    if (offset > 0) {
      indices.push(a, b, c, b, d, c);
    } else {
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xd9e1ec,
    roughness: 0.55,
    metalness: 0.2,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
scene.add(buildBarrierWall(-WALL_OFFSET));
scene.add(buildBarrierWall(WALL_OFFSET));

// Start/Finish Line + Gantry
{
  const s0 = trackSamples[0];
  const yaw0 = Math.atan2(-s0.tangent.x, -s0.tangent.z);

  // Checkered line
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d");
  const sq = 16;
  for (let y = 0; y < 64; y += sq) {
    for (let x = 0; x < 256; x += sq) {
      g.fillStyle = ((x / sq + y / sq) % 2 === 0) ? "#ffffff" : "#111419";
      g.fillRect(x, y, sq, sq);
    }
  }
  const chkTex = new THREE.CanvasTexture(c);
  const lineMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, 3.6),
    new THREE.MeshStandardMaterial({ map: chkTex, roughness: 0.8 })
  );
  lineMesh.rotation.x = -Math.PI / 2;
  lineMesh.rotation.z = yaw0;
  lineMesh.position.set(s0.pos.x, 0.035, s0.pos.z);
  scene.add(lineMesh);

  // Gantry arch
  const gantry = new THREE.Group();
  gantry.position.copy(s0.pos);
  gantry.rotation.y = yaw0;

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1b202b, metalness: 0.5, roughness: 0.4 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xe10600, roughness: 0.35 });

  const pL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 9.5, 1.4), pillarMat);
  pL.position.set(-ROAD_HALF_WIDTH - 2.6, 4.75, 0);
  pL.castShadow = true;
  const pR = pL.clone();
  pR.position.x = ROAD_HALF_WIDTH + 2.6;

  const beam = new THREE.Mesh(new THREE.BoxGeometry((ROAD_HALF_WIDTH + 3.2) * 2, 2.2, 1.8), pillarMat);
  beam.position.set(0, 9.2, 0);
  beam.castShadow = true;

  const stripe = new THREE.Mesh(new THREE.BoxGeometry((ROAD_HALF_WIDTH + 3.2) * 2, 0.45, 1.9), redMat);
  stripe.position.set(0, 8.2, 0);

  gantry.add(pL, pR, beam, stripe);
  scene.add(gantry);
}

// Trackside Scenery (Grandstands, Trees, Distance Boards)
function addScenery() {
  const standMat = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xeff3f8, roughness: 0.5 });
  const seatColors = [0xe10600, 0x00b4d8, 0xffbe0b, 0x4cc9f0];

  const standIndices = [8, 35, 190, 340];
  standIndices.forEach((idx, n) => {
    const s = trackSamples[idx % TRACK_SAMPLES];
    const side = n % 2 === 0 ? -1 : 1;
    const pos = s.pos.clone().addScaledVector(s.right, side * (WALL_OFFSET + 14));
    const yaw = Math.atan2(-s.tangent.x, -s.tangent.z);

    const group = new THREE.Group();
    group.position.copy(pos);
    group.rotation.y = yaw + (side === 1 ? Math.PI : 0);

    const base = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 36), standMat);
    base.position.y = 3;
    base.castShadow = true;
    base.receiveShadow = true;

    const seats = new THREE.Mesh(
      new THREE.BoxGeometry(6, 4.2, 34),
      new THREE.MeshStandardMaterial({ color: seatColors[n % seatColors.length], roughness: 0.8 })
    );
    seats.position.set(2.5, 3.8, 0);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(13, 0.6, 38), roofMat);
    roof.position.set(1, 9.2, 0);
    roof.castShadow = true;

    group.add(base, seats, roof);
    scene.add(group);
  });

  // Trees around the circuit
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c4028 });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x1e5631 });
  const trunkGeo = new THREE.CylinderGeometry(0.45, 0.65, 3.2, 6);
  const leafGeo = new THREE.ConeGeometry(2.8, 7.2, 7);

  for (let i = 0; i < TRACK_SAMPLES; i += 7) {
    const s = trackSamples[i];
    for (const side of [-1, 1]) {
      if (Math.random() < 0.35) continue;
      const dist = WALL_OFFSET + 18 + Math.random() * 38;
      const pos = s.pos.clone().addScaledVector(s.right, side * dist);

      // Avoid placing trees on another part of the track
      let tooClose = false;
      for (let j = 0; j < TRACK_SAMPLES; j += 10) {
        if (pos.distanceToSquared(trackSamples[j].pos) < (WALL_OFFSET + 8) ** 2) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const tree = new THREE.Group();
      tree.position.set(pos.x, 0, pos.z);
      const scale = 0.85 + Math.random() * 0.65;
      tree.scale.setScalar(scale);

      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.6;
      const leaves = new THREE.Mesh(leafGeo, leafMat);
      leaves.position.y = 5.4;
      leaves.castShadow = true;

      tree.add(trunk, leaves);
      scene.add(tree);
    }
  }
}
addScenery();

// ============================================================
// Procedural 3D Formula 1 Car Builder
// ============================================================
function createF1Car(primaryColor, accentColor, helmetColor) {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.28,
    metalness: 0.45
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.32,
    metalness: 0.35
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.6,
    metalness: 0.25
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x15171c,
    roughness: 0.9
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd4e1,
    roughness: 0.35,
    metalness: 0.75
  });

  // Floor / Plank
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 4.3), carbonMat);
  floor.position.set(0, 0.22, 0.1);
  floor.castShadow = true;
  root.add(floor);

  // Main Monocoque Chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 3.2), bodyMat);
  chassis.position.set(0, 0.5, 0.05);
  chassis.castShadow = true;
  root.add(chassis);

  // Tapered Nose Cone (-Z is forward)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.32, 1.55), bodyMat);
  nose.position.set(0, 0.42, -1.95);
  nose.rotation.x = 0.08;
  nose.castShadow = true;
  root.add(nose);

  // Sidepods
  const podGeo = new THREE.BoxGeometry(0.52, 0.42, 2.05);
  const podL = new THREE.Mesh(podGeo, bodyMat);
  podL.position.set(-0.68, 0.46, 0.25);
  podL.castShadow = true;
  const podR = podL.clone();
  podR.position.x = 0.68;
  root.add(podL, podR);

  // Sidepod Accent Stripes
  const stripeGeo = new THREE.BoxGeometry(0.55, 0.12, 1.85);
  const stL = new THREE.Mesh(stripeGeo, accentMat);
  stL.position.set(-0.69, 0.62, 0.25);
  const stR = stL.clone();
  stR.position.x = 0.69;
  root.add(stL, stR);

  // Engine Cover + Airbox
  const engineCover = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 1.65), bodyMat);
  engineCover.position.set(0, 0.84, 0.85);
  engineCover.castShadow = true;
  root.add(engineCover);

  // Driver Helmet
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 14),
    new THREE.MeshStandardMaterial({ color: helmetColor, roughness: 0.2, metalness: 0.5 })
  );
  helmet.position.set(0, 0.86, -0.15);
  root.add(helmet);

  // Halo Bar
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 18, Math.PI), carbonMat);
  halo.rotation.x = Math.PI / 2;
  halo.rotation.z = Math.PI;
  halo.position.set(0, 0.92, -0.2);
  root.add(halo);

  // Front Wing
  const fWing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.62), accentMat);
  fWing.position.set(0, 0.24, -2.62);
  fWing.castShadow = true;
  root.add(fWing);

  const fEndL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.68), carbonMat);
  fEndL.position.set(-1.08, 0.32, -2.62);
  const fEndR = fEndL.clone();
  fEndR.position.x = 1.08;
  root.add(fEndL, fEndR);

  // Rear Wing Assembly (with animated DRS flap)
  const rPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.45), carbonMat);
  rPillarL.position.set(-0.68, 0.78, 2.08);
  const rPillarR = rPillarL.clone();
  rPillarR.position.x = 0.68;
  root.add(rPillarL, rPillarR);

  const rMainPlane = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.42), carbonMat);
  rMainPlane.position.set(0, 0.96, 2.05);
  root.add(rMainPlane);

  const drsFlap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.34), accentMat);
  drsFlap.position.set(0, 1.14, 2.12);
  drsFlap.rotation.x = 0.42;
  root.add(drsFlap);

  // Rear Brake / Rain Light
  const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
  const brakeLight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.08), brakeLightMat);
  brakeLight.position.set(0, 0.42, 2.28);
  root.add(brakeLight);

  // Wheels (4 chunky F1 slicks)
  const wheels = [];
  const frontPivots = [];
  const wheelCoords = [
    { x: -1.04, y: 0.38, z: -1.52, front: true },
    { x: 1.04, y: 0.38, z: -1.52, front: true },
    { x: -1.08, y: 0.4, z: 1.48, front: false },
    { x: 1.08, y: 0.4, z: 1.48, front: false }
  ];

  for (const wc of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wc.x, wc.y, wc.z);

    const radius = wc.front ? 0.38 : 0.41;
    const width = wc.front ? 0.36 : 0.44;
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 12), rimMat);
    rim.rotation.z = Math.PI / 2;

    const spinGroup = new THREE.Group();
    spinGroup.add(tire, rim);
    pivot.add(spinGroup);
    root.add(pivot);

    wheels.push(spinGroup);
    if (wc.front) frontPivots.push(pivot);
  }

  return {
    mesh: root,
    wheels,
    frontPivots,
    drsFlap,
    brakeLightMat
  };
}

// ============================================================
// Player & AI Cars
// ============================================================
const playerCarVisual = createF1Car(0xe10600, 0xffffff, 0xffbe0b);
scene.add(playerCarVisual.mesh);

const AI_CONFIGS = [
  { name: "VER", primary: 0x1e3a8a, accent: 0xfacc15, helmet: 0xffffff, speed: 74, lane: -3.6, startOffset: 0.028 },
  { name: "HAM", primary: 0x14b8a6, accent: 0x0f172a, helmet: 0xfef08a, speed: 72, lane: 3.6, startOffset: 0.022 },
  { name: "NOR", primary: 0xf97316, accent: 0x111827, helmet: 0x38bdf8, speed: 70, lane: -3.6, startOffset: 0.017 },
  { name: "LEC", primary: 0xb91c1c, accent: 0xfef08a, helmet: 0xfef2f2, speed: 68, lane: 3.6, startOffset: 0.011 },
  { name: "ALO", primary: 0x047857, accent: 0xa3e635, helmet: 0x60a5fa, speed: 66, lane: -3.6, startOffset: 0.005 }
];

const aiCars = AI_CONFIGS.map((cfg) => {
  const vis = createF1Car(cfg.primary, cfg.accent, cfg.helmet);
  scene.add(vis.mesh);
  return {
    ...cfg,
    vis,
    u: cfg.startOffset,
    lap: 0,
    currentSpeed: 0,
    pos: new THREE.Vector3(),
    yaw: 0
  };
});

// ============================================================
// Race State & Player Physics
// ============================================================
const player = {
  pos: new THREE.Vector3(),
  yaw: 0,
  speed: 0,
  steerAngle: 0,
  ers: 100,
  drsActive: false,
  sampleIdx: 0,
  u: 0,
  lap: 0,
  lapStartTime: 0,
  bestLap: 0,
  offTrack: false
};

let raceState = "menu"; // menu | countdown | racing | finished
let raceTime = 0;
let countdownTimer = 0;
let litPods = 0;
let bannerTimer = 0;
let camMode = 0; // 0: Chase, 1: T-Cam, 2: Nose
const CAM_NAMES = ["CHASE", "T-CAM", "NOSE"];

const input = {
  gas: false,
  brake: false,
  left: false,
  right: false,
  boost: false
};

function findNearestSample(pos, hintIdx) {
  let bestIdx = hintIdx;
  let bestDistSq = Infinity;
  const searchRadius = 35;

  for (let offset = -searchRadius; offset <= searchRadius; offset++) {
    const idx = (hintIdx + offset + TRACK_SAMPLES) % TRACK_SAMPLES;
    const dSq = pos.distanceToSquared(trackSamples[idx].pos);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestIdx = idx;
    }
  }

  // Fallback global search if jumped far
  if (bestDistSq > 900) {
    for (let i = 0; i < TRACK_SAMPLES; i++) {
      const dSq = pos.distanceToSquared(trackSamples[i].pos);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
  }
  return bestIdx;
}

function getSampleAtU(u) {
  const wrapped = ((u % 1) + 1) % 1;
  const f = wrapped * TRACK_SAMPLES;
  const i0 = Math.floor(f) % TRACK_SAMPLES;
  const i1 = (i0 + 1) % TRACK_SAMPLES;
  const t = f - Math.floor(f);
  const s0 = trackSamples[i0];
  const s1 = trackSamples[i1];
  const pos = new THREE.Vector3().lerpVectors(s0.pos, s1.pos, t);
  const tangent = new THREE.Vector3().lerpVectors(s0.tangent, s1.tangent, t).normalize();
  const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  return { pos, tangent, right };
}

function showBanner(text, duration = 1.6) {
  bannerMsg.textContent = text;
  bannerMsg.classList.remove("hidden");
  bannerTimer = duration;
}

function resetRace(startImmediately = false) {
  raceTime = 0;
  countdownTimer = 0;
  litPods = 0;

  // Place player at P6 grid slot slightly behind start line
  const startU = 0.996;
  const ps = getSampleAtU(startU);
  player.pos.copy(ps.pos).addScaledVector(ps.right, 3.6);
  player.yaw = Math.atan2(-ps.tangent.x, -ps.tangent.z);
  player.speed = 0;
  player.steerAngle = 0;
  player.ers = 100;
  player.drsActive = false;
  player.sampleIdx = Math.floor(startU * TRACK_SAMPLES);
  player.u = startU;
  player.lap = -1; // Crosses start line immediately to begin Lap 1 (index 0)
  player.lapStartTime = 0;
  player.bestLap = 0;
  player.offTrack = false;

  playerCarVisual.mesh.position.copy(player.pos);
  playerCarVisual.mesh.rotation.y = player.yaw;

  // Reset AI cars on grid ahead of player
  aiCars.forEach((ai) => {
    ai.u = ai.startOffset;
    ai.lap = 0;
    ai.currentSpeed = 0;
    const s = getSampleAtU(ai.u);
    ai.pos.copy(s.pos).addScaledVector(s.right, ai.lane);
    ai.yaw = Math.atan2(-s.tangent.x, -s.tangent.z);
    ai.vis.mesh.position.copy(ai.pos);
    ai.vis.mesh.rotation.y = ai.yaw;
  });

  lightPods.forEach((p) => p.classList.remove("on"));
  bannerMsg.classList.add("hidden");
  resultGrid.classList.add("hidden");

  if (startImmediately) {
    initAudio();
    overlay.classList.remove("visible");
    startLightsEl.classList.remove("hidden");
    raceState = "countdown";
  } else {
    startLightsEl.classList.add("hidden");
    raceState = "menu";
  }

  updateHud();
}

function finishRace() {
  raceState = "finished";
  const rank = computePlayerPosition();
  overlayTitle.textContent = rank === 1 ? "VICTORY! P1" : `FINISHED P${rank}`;
  overlaySub.textContent =
    rank === 1
      ? "완벽한 주행으로 APEX 그랑프리 우승을 차지했습니다!"
      : "3랩 완주! 브레이킹 포인트와 DRS 타이밍을 다듬어 P1에 도전해 보세요.";

  resPos.textContent = `P${rank}`;
  resTotal.textContent = formatTime(raceTime);
  resBest.textContent = formatTime(player.bestLap);
  resultGrid.classList.remove("hidden");
  startBtn.textContent = "RACE AGAIN";
  overlay.classList.add("visible");
  playBeep(880, 0.35, 0.1);
}

function computePlayerPosition() {
  const playerTotal = Math.max(0, player.lap) + (player.lap < 0 ? player.u - 1 : player.u);
  let ahead = 0;
  for (const ai of aiCars) {
    const aiTotal = ai.lap + ai.u;
    if (aiTotal > playerTotal) ahead++;
  }
  return ahead + 1;
}

// ============================================================
// Update Loop
// ============================================================
function updateCountdown(dt) {
  countdownTimer += dt;
  const targetPods = Math.min(5, Math.floor(countdownTimer / 0.42) + 1);
  if (countdownTimer < 2.1) {
    while (litPods < targetPods) {
      lightPods[litPods].classList.add("on");
      playBeep(440, 0.12, 0.08);
      litPods++;
    }
  } else if (countdownTimer >= 2.55) {
    lightPods.forEach((p) => p.classList.remove("on"));
    startLightsEl.classList.add("hidden");
    raceState = "racing";
    player.lapStartTime = 0;
    playBeep(880, 0.25, 0.11);
    showBanner("LIGHTS OUT!", 1.4);
  }
}

function updatePlayer(dt) {
  const drsRequested = input.boost && player.ers > 2 && input.gas && player.speed > 20;
  player.drsActive = drsRequested;

  if (player.drsActive) {
    player.ers = Math.max(0, player.ers - 26 * dt);
  } else {
    const rechargeRate = input.brake ? 22 : 7;
    player.ers = Math.min(100, player.ers + rechargeRate * dt);
  }

  const maxSpeed = player.drsActive ? 95 : 83; // m/s (~342 km/h with DRS, ~299 km/h normal)
  const accel = player.drsActive ? 42 : 31;
  const brakeForce = 56;
  const drag = player.offTrack ? 1.55 : 0.36;

  if (input.gas) {
    player.speed += accel * dt;
  } else if (input.brake) {
    if (player.speed > 1) {
      player.speed = Math.max(0, player.speed - brakeForce * dt);
    } else {
      player.speed = Math.max(-16, player.speed - 18 * dt);
    }
  }

  // Natural aerodynamic drag & off-track slowdown
  player.speed -= player.speed * drag * dt;
  if (player.offTrack && player.speed > 44) {
    player.speed -= 34 * dt;
  }
  player.speed = Math.min(maxSpeed, Math.max(-16, player.speed));

  // Steering (speed-sensitive)
  const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  const targetSteer = steerInput * 0.45;
  player.steerAngle += (targetSteer - player.steerAngle) * Math.min(1, dt * 11);

  if (Math.abs(player.speed) > 0.4) {
    const speedNorm = Math.min(1, Math.abs(player.speed) / 85);
    const turnRate = (2.25 - speedNorm * 0.85) * (player.speed >= 0 ? 1 : -1);
    player.yaw += player.steerAngle * turnRate * dt;
  }

  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  player.pos.x += fx * player.speed * dt;
  player.pos.z += fz * player.speed * dt;

  // Track projection & barrier collision
  player.sampleIdx = findNearestSample(player.pos, player.sampleIdx);
  const s = trackSamples[player.sampleIdx];
  const rel = new THREE.Vector3().subVectors(player.pos, s.pos);
  const lat = rel.dot(s.right);

  player.offTrack = Math.abs(lat) > ROAD_HALF_WIDTH + 0.6;

  const wallLimit = WALL_OFFSET - 1.3;
  if (Math.abs(lat) > wallLimit) {
    const sign = Math.sign(lat);
    const excess = Math.abs(lat) - wallLimit;
    player.pos.addScaledVector(s.right, -sign * excess);
    player.speed *= 0.82;
    // Gently align heading toward track tangent on wall rub
    const trackYaw = Math.atan2(-s.tangent.x, -s.tangent.z);
    const diff = Math.atan2(Math.sin(trackYaw - player.yaw), Math.cos(trackYaw - player.yaw));
    player.yaw += diff * 0.25;
  }

  // Lap progress tracking
  const prevU = player.u;
  player.u = s.u;

  if (prevU > 0.85 && player.u < 0.15) {
    if (player.lap >= 0) {
      const lapDuration = raceTime - player.lapStartTime;
      if (lapDuration > 8) {
        if (player.bestLap === 0 || lapDuration < player.bestLap) {
          player.bestLap = lapDuration;
        }
        if (savedBestLap === 0 || lapDuration < savedBestLap) {
          savedBestLap = lapDuration;
          localStorage.setItem(STORAGE_BEST_LAP, String(savedBestLap));
          bestVal.textContent = formatTime(savedBestLap);
        }
      }
    }
    player.lap++;
    player.lapStartTime = raceTime;

    if (player.lap >= TOTAL_LAPS) {
      finishRace();
    } else if (player.lap === TOTAL_LAPS - 1) {
      showBanner("FINAL LAP!", 1.8);
      playBeep(700, 0.2, 0.09);
    } else if (player.lap > 0) {
      showBanner(`LAP ${player.lap + 1} / ${TOTAL_LAPS}`, 1.4);
      playBeep(620, 0.15, 0.07);
    }
  } else if (prevU < 0.15 && player.u > 0.85) {
    player.lap--;
  }

  // Visual updates on player F1 car
  playerCarVisual.mesh.position.copy(player.pos);
  playerCarVisual.mesh.rotation.y = player.yaw;
  playerCarVisual.mesh.rotation.z = -player.steerAngle * Math.min(1, player.speed / 60) * 0.08;

  for (const w of playerCarVisual.wheels) {
    w.rotation.x -= (player.speed * dt) / 0.4;
  }
  for (const fp of playerCarVisual.frontPivots) {
    fp.rotation.y = player.steerAngle * 0.7;
  }
  // Open DRS flap when active
  playerCarVisual.drsFlap.rotation.x = player.drsActive ? 0.05 : 0.44;
  playerCarVisual.brakeLightMat.color.setHex(input.brake ? 0xff4444 : 0x550000);
}

function updateAI(dt) {
  const totalTrackLen = circuitCurve.getLength();
  for (const ai of aiCars) {
    // Corner slowdown lookahead
    const sNow = getSampleAtU(ai.u);
    const sAhead = getSampleAtU(ai.u + 0.035);
    const dot = Math.max(-1, Math.min(1, sNow.tangent.dot(sAhead.tangent)));
    const cornerFactor = 0.68 + 0.32 * Math.max(0, dot);
    const targetSpeed = ai.speed * cornerFactor;

    ai.currentSpeed += (targetSpeed - ai.currentSpeed) * Math.min(1, dt * 2.5);
    const prevU = ai.u;
    ai.u = (ai.u + (ai.currentSpeed * dt) / totalTrackLen) % 1;
    if (prevU > 0.85 && ai.u < 0.15) ai.lap++;

    const s = getSampleAtU(ai.u);
    ai.pos.copy(s.pos).addScaledVector(s.right, ai.lane);
    ai.yaw = Math.atan2(-s.tangent.x, -s.tangent.z);

    ai.vis.mesh.position.copy(ai.pos);
    ai.vis.mesh.rotation.y = ai.yaw;
    for (const w of ai.vis.wheels) {
      w.rotation.x -= (ai.currentSpeed * dt) / 0.4;
    }

    // Soft collision between player and AI
    const dx = player.pos.x - ai.pos.x;
    const dz = player.pos.z - ai.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.6 && dist > 0.01) {
      const push = (2.6 - dist) * 0.65;
      player.pos.x += (dx / dist) * push;
      player.pos.z += (dz / dist) * push;
      player.speed *= 0.94;
    }
  }
}

function updateCamera(dt) {
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  const speedRatio = Math.min(1, Math.abs(player.speed) / 90);

  const targetFov = (camMode === 0 ? 64 : 74) + speedRatio * 14 + (player.drsActive ? 5 : 0);
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
  camera.updateProjectionMatrix();

  if (camMode === 0) {
    // Dynamic Chase Cam
    const dist = 7.4 + speedRatio * 1.1;
    const height = 2.85 + speedRatio * 0.25;
    const desired = new THREE.Vector3(
      player.pos.x - fx * dist,
      player.pos.y + height,
      player.pos.z - fz * dist
    );
    camera.position.lerp(desired, Math.min(1, dt * 11));
    const look = new THREE.Vector3(
      player.pos.x + fx * 10,
      player.pos.y + 1.0,
      player.pos.z + fz * 10
    );
    camera.lookAt(look);
  } else if (camMode === 1) {
    // Classic F1 T-Cam (above halo)
    camera.position.set(
      player.pos.x - fx * 0.45,
      player.pos.y + 1.52,
      player.pos.z - fz * 0.45
    );
    camera.lookAt(
      player.pos.x + fx * 22,
      player.pos.y + 1.1,
      player.pos.z + fz * 22
    );
  } else {
    // Low Nose Cam
    camera.position.set(
      player.pos.x + fx * 1.4,
      player.pos.y + 0.85,
      player.pos.z + fz * 1.4
    );
    camera.lookAt(
      player.pos.x + fx * 28,
      player.pos.y + 0.72,
      player.pos.z + fz * 28
    );
  }
}

function updateHud() {
  const kmh = Math.round(Math.abs(player.speed) * 3.6);
  speedVal.textContent = String(kmh);

  // 8-speed F1 Gearbox simulation
  let gear = "N";
  let rpmRatio = 0.15;
  if (player.speed < -0.5) {
    gear = "R";
    rpmRatio = 0.45;
  } else if (kmh > 2) {
    const thresholds = [0, 72, 118, 160, 200, 238, 275, 310, 360];
    let gIdx = 1;
    for (let i = 1; i <= 8; i++) {
      if (kmh >= thresholds[i - 1]) gIdx = i;
    }
    gear = String(gIdx);
    const low = thresholds[gIdx - 1];
    const high = thresholds[gIdx];
    rpmRatio = Math.min(1, Math.max(0.25, (kmh - low) / Math.max(1, high - low)));
  }
  gearVal.textContent = gear;

  // RPM LEDs
  const lit = Math.round(rpmRatio * 15);
  for (let i = 0; i < 15; i++) {
    rpmLeds[i].className = "rpm-led";
    if (i < lit) {
      if (i < 5) rpmLeds[i].classList.add("g");
      else if (i < 10) rpmLeds[i].classList.add("r");
      else rpmLeds[i].classList.add("b");
    }
  }

  // ERS / DRS
  ersFill.style.width = `${Math.round(player.ers)}%`;
  if (player.drsActive) {
    drsTag.textContent = "ACTIVE";
    drsTag.classList.add("active");
  } else {
    drsTag.textContent = player.ers > 15 ? "READY" : "LOW";
    drsTag.classList.remove("active");
  }

  // Timing & Pos
  const shownLap = Math.min(TOTAL_LAPS, Math.max(1, player.lap + 1));
  lapVal.innerHTML = `${shownLap}<small>/${TOTAL_LAPS}</small>`;
  posVal.innerHTML = `P${computePlayerPosition()}<small>/6</small>`;
  timeVal.textContent = formatTime(raceTime);

  updateEngineAudio(rpmRatio, raceState === "racing" || raceState === "countdown", player.drsActive);
}

// Minimap rendering
const mapBounds = (() => {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const s of trackSamples) {
    minX = Math.min(minX, s.pos.x);
    maxX = Math.max(maxX, s.pos.x);
    minZ = Math.min(minZ, s.pos.z);
    maxZ = Math.max(maxZ, s.pos.z);
  }
  return { minX, maxX, minZ, maxZ };
})();

function drawMinimap() {
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  const pad = 16;
  const spanX = mapBounds.maxX - mapBounds.minX;
  const spanZ = mapBounds.maxZ - mapBounds.minZ;
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);

  const toX = (x) => pad + (x - mapBounds.minX) * scale + (w - pad * 2 - spanX * scale) * 0.5;
  const toY = (z) => pad + (z - mapBounds.minZ) * scale + (h - pad * 2 - spanZ * scale) * 0.5;

  minimapCtx.clearRect(0, 0, w, h);

  // Track outline
  minimapCtx.strokeStyle = "rgba(255,255,255,0.28)";
  minimapCtx.lineWidth = 6;
  minimapCtx.beginPath();
  trackSamples.forEach((s, i) => {
    const mx = toX(s.pos.x);
    const my = toY(s.pos.z);
    if (i === 0) minimapCtx.moveTo(mx, my);
    else minimapCtx.lineTo(mx, my);
  });
  minimapCtx.closePath();
  minimapCtx.stroke();

  // AI Dots
  for (const ai of aiCars) {
    minimapCtx.fillStyle = "#94a3b8";
    minimapCtx.beginPath();
    minimapCtx.arc(toX(ai.pos.x), toY(ai.pos.z), 3.2, 0, Math.PI * 2);
    minimapCtx.fill();
  }

  // Player Dot
  minimapCtx.fillStyle = "#ff2424";
  minimapCtx.beginPath();
  minimapCtx.arc(toX(player.pos.x), toY(player.pos.z), 4.6, 0, Math.PI * 2);
  minimapCtx.fill();
  minimapCtx.strokeStyle = "#ffffff";
  minimapCtx.lineWidth = 1.5;
  minimapCtx.stroke();
}

// ============================================================
// Main Animation Loop
// ============================================================
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (bannerTimer > 0) {
    bannerTimer -= dt;
    if (bannerTimer <= 0) bannerMsg.classList.add("hidden");
  }

  if (raceState === "countdown") {
    updateCountdown(dt);
    updateCamera(dt);
    updateHud();
  } else if (raceState === "racing") {
    raceTime += dt;
    updatePlayer(dt);
    updateAI(dt);
    updateCamera(dt);
    updateHud();
  } else {
    // Menu / Finished scenic orbit around player F1 car
    const angle = now * 0.00035;
    camera.position.set(
      player.pos.x + Math.sin(angle) * 9.5,
      player.pos.y + 3.2,
      player.pos.z + Math.cos(angle) * 9.5
    );
    camera.lookAt(player.pos.x, player.pos.y + 0.7, player.pos.z);
    updateEngineAudio(0, false, false);
  }

  drawMinimap();
  renderer.render(scene, camera);
}

// ============================================================
// Controls & Events
// ============================================================
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === "Enter" || (e.code === "Space" && (raceState === "menu" || raceState === "finished"))) {
    resetRace(true);
    return;
  }
  if (e.code === "KeyW" || e.code === "ArrowUp") input.gas = true;
  if (e.code === "KeyS" || e.code === "ArrowDown") input.brake = true;
  if (e.code === "KeyA" || e.code === "ArrowLeft") input.left = true;
  if (e.code === "KeyD" || e.code === "ArrowRight") input.right = true;
  if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") input.boost = true;

  if (e.code === "KeyC") {
    camMode = (camMode + 1) % CAM_NAMES.length;
    camBtn.textContent = `CAM: ${CAM_NAMES[camMode]}`;
  }
  if (e.code === "KeyM") {
    muted = !muted;
    muteBtn.textContent = muted ? "SFX OFF" : "SFX ON";
  }
  if (e.code === "KeyR" && raceState !== "menu") {
    resetRace(true);
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "KeyW" || e.code === "ArrowUp") input.gas = false;
  if (e.code === "KeyS" || e.code === "ArrowDown") input.brake = false;
  if (e.code === "KeyA" || e.code === "ArrowLeft") input.left = false;
  if (e.code === "KeyD" || e.code === "ArrowRight") input.right = false;
  if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") input.boost = false;
});

function bindTouch(id, key) {
  const el = document.getElementById(id);
  if (!el) return;
  const set = (v) => (e) => {
    e.preventDefault();
    input[key] = v;
  };
  el.addEventListener("pointerdown", set(true));
  el.addEventListener("pointerup", set(false));
  el.addEventListener("pointerleave", set(false));
  el.addEventListener("pointercancel", set(false));
}
bindTouch("t-left", "left");
bindTouch("t-right", "right");
bindTouch("t-gas", "gas");
bindTouch("t-brake", "brake");
bindTouch("t-boost", "boost");

startBtn.addEventListener("click", () => resetRace(true));
restartBtn.addEventListener("click", () => resetRace(true));
camBtn.addEventListener("click", () => {
  camMode = (camMode + 1) % CAM_NAMES.length;
  camBtn.textContent = `CAM: ${CAM_NAMES[camMode]}`;
});
muteBtn.addEventListener("click", () => {
  initAudio();
  muted = !muted;
  muteBtn.textContent = muted ? "SFX OFF" : "SFX ON";
});

resetRace(false);
requestAnimationFrame(animate);
