// Simple Flappy-like game (with sound) with two types of game modes: Classic and Silly Bird
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const W = canvas.width;
const H = canvas.height;

let gravity = 0.6;
let flapPower = -10;
let pipeSpeed = 2.2;
let pipeGap = 150;
let pipeWidth = 60;
const spawnIntervalClassic = 1400; // ms
const spawnIntervalSilly = 2500;   // ms - cột cách xa hơn trong chế độ Silly

let bird = null;
let pipes = [];
let lastSpawn = 0;
let score = 0;
let running = false;
let gameOver = false;
let lastTime = 0;
let mode = 'classic'; // 'classic' | 'silly'
let sillyNextFlap = 0;
let sillyControlUp = false;
let sillyControlDown = false;
const sillyPipeControlSpeed = 0.5; // px per ms ~ 500px/s

// --- Audio setup (Web Audio API) ---
let audioCtx = null;
let masterGain = null;
let soundOn = true;

function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.12; // master volume
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    // resume must be in response to user gesture; calling from flap/click will be fine
    audioCtx.resume();
  }
}

function playBeep(frequency = 600, durationMs = 120, type = 'sine') {
  if (!soundOn) return;
  ensureAudio();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = type;
  osc.frequency.value = frequency;

  // tiny fade in & out to avoid clicks
  gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(1.0, audioCtx.currentTime + 0.01);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start();
  const stopTime = audioCtx.currentTime + durationMs / 1000;
  gain.gain.exponentialRampToValueAtTime(0.0001, stopTime);
  osc.stop(stopTime + 0.02);
}

// helpers to play different sound types
function playFlapSound() { playBeep(900, 90, 'sine'); }
function playScoreSound() { 
  // two quick beeps for nicer feel
  playBeep(1200, 80, 'triangle');
  setTimeout(() => { playBeep(1600, 60, 'triangle'); }, 90);
}
function playHitSound() { playBeep(180, 350, 'sawtooth'); }

// --- Game logic ---
function reset() {
  bird = { x: 80, y: H/2, r: 14, vy: 0 };
  pipes = [];
  lastSpawn = performance.now();
  score = 0;
  running = false;
  gameOver = false;
  sillyNextFlap = performance.now() + 400;
  document.getElementById('score').textContent = 0;

  updateUiForMode();
}

function getPipeGap() {
  // tăng thêm 80px trong chế độ Silly Bird
  return mode === 'silly' ? pipeGap + 80 : pipeGap;
}

function updateUiForMode() {
  const modeBtn = document.getElementById('modeBtn');
  if (modeBtn) {
    modeBtn.textContent = mode === 'classic' ? 'Mode: Classic' : 'Mode: Silly Bird';
  }

  const hint = document.querySelector('.hint');
  if (hint) {
    if (mode === 'classic') {
      hint.textContent = 'Chế độ Classic: Click / Touch / Space để flap — nhấn R để chơi lại';
    } else {
      hint.textContent = 'Chế độ Silly Bird: dùng phím ↑ / ↓ để di chuyển ống, nhấn R để chơi lại';
    }
  }
}

function spawnPipe() {
  const minY = 80;
  const gap = getPipeGap();
  const maxY = H - 80 - gap;
  const topY = Math.floor(Math.random() * (maxY - minY + 1)) + minY;
  pipes.push({
    x: W + 10,
    top: topY,
    passed: false
  });
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function circleRectCollision(cx, cy, r, rx, ry, rw, rh) {
  const closestX = clamp(cx, rx, rx + rw);
  const closestY = clamp(cy, ry, ry + rh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx*dx + dy*dy <= r*r;
}

function updateSillyBird(now) {
  const highLimit = 80;        // quá cao thì ngừng flap
  const lowLimit = H - 100;    // quá thấp thì bắt buộc flap để tránh chạm đất

  // logic auto flap
  if (bird.y + bird.r > lowLimit) {
    // quá thấp, ép chim flap mạnh lên
    bird.vy = flapPower;
    sillyNextFlap = now + 250;
  } else if (bird.y - bird.r < highLimit) {
    // quá cao, không flap, chỉ rơi tự nhiên
  } else if (now >= sillyNextFlap) {
    // vùng giữa: flap ngẫu nhiên trong khoảng thời gian nhất định
    if (Math.random() < 0.5) {
      bird.vy = flapPower * (0.8 + Math.random() * 0.4);
    }
    sillyNextFlap = now + 250 + Math.random() * 500;
  }

  bird.vy += gravity;
  bird.y += bird.vy;
}

function getControllablePipe() {
  // cột đầu tiên phía trước chim (chưa được "passed")
  for (const p of pipes) {
    if (!p.passed) return p;
  }
  return null;
}

function shiftPipes(dy) {
  const pipe = getControllablePipe();
  if (!pipe) return;
  const minY = 80;
  const gap = getPipeGap();
  const maxY = H - 80 - gap;

  pipe.top = clamp(pipe.top + dy, minY, maxY);
}

function update(dt) {
  if (!running || gameOver) return;

  const now = performance.now();

  // bird physics
  if (mode === 'silly') {
    updateSillyBird(now);
  } else {
    bird.vy += gravity;
    bird.y += bird.vy;
  }

  // spawn pipes
  const spawnInterval = mode === 'silly' ? spawnIntervalSilly : spawnIntervalClassic;
  if (now - lastSpawn > spawnInterval) {
    spawnPipe();
    lastSpawn = now;
  }

  // điều khiển ống liên tục bằng phím ↑ / ↓ trong chế độ Silly
  if (mode === 'silly') {
    let dir = 0;
    if (sillyControlUp) dir -= 1;
    if (sillyControlDown) dir += 1;
    if (dir !== 0) {
      shiftPipes(dir * sillyPipeControlSpeed * dt);
    }
  }

  // move pipes and check collisions/score
  for (let i = pipes.length - 1; i >= 0; i--) {
    const p = pipes[i];
    p.x -= pipeSpeed;
    const gap = getPipeGap();

    if (!p.passed && p.x + pipeWidth < bird.x) {
      p.passed = true;
      score++;
      document.getElementById('score').textContent = score;
      playScoreSound();
    }

    if (circleRectCollision(bird.x, bird.y, bird.r, p.x, 0, pipeWidth, p.top) ||
        circleRectCollision(bird.x, bird.y, bird.r, p.x, p.top + gap, pipeWidth, H - (p.top + gap))) {
      gameOver = true;
      running = false;
      playHitSound();
    }

    // remove off-screen
    if (p.x + pipeWidth < -50) pipes.splice(i, 1);
  }

  // ground / ceiling collision
  if (bird.y - bird.r <= 0 || bird.y + bird.r >= H) {
    if (!gameOver) {
      gameOver = true;
      running = false;
      playHitSound();
    }
  }
}

function draw() {
  // clear
  ctx.clearRect(0,0,W,H);

  // draw pipes
  for (let p of pipes) {
    const gap = getPipeGap();
    // top pipe
    ctx.fillStyle = '#2e8b57';
    ctx.fillRect(p.x, 0, pipeWidth, p.top);
    // bottom pipe
    ctx.fillRect(p.x, p.top + gap, pipeWidth, H - (p.top + gap));
    // pipe cap for style
    ctx.fillStyle = '#226b43';
    ctx.fillRect(p.x-4, p.top - 8, pipeWidth + 8, 8);
    ctx.fillRect(p.x-4, p.top + gap, pipeWidth + 8, 8);
  }

  // draw bird
  ctx.beginPath();
  ctx.fillStyle = '#ff6b6b';
  ctx.arc(bird.x, bird.y, bird.r, 0, Math.PI*2);
  ctx.fill();
  // eye
  ctx.beginPath();
  ctx.fillStyle = '#fff';
  ctx.arc(bird.x + 5, bird.y - 4, 3.2, 0, Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = '#000';
  ctx.arc(bird.x + 6, bird.y - 4, 1.3, 0, Math.PI*2);
  ctx.fill();

  // if game over text
  if (gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(W/2 - 110, H/2 - 50, 220, 100);
    ctx.fillStyle = '#fff';
    ctx.font = '20px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', W/2, H/2 - 10);
    ctx.font = '14px system-ui';
    ctx.fillText('Press R to restart', W/2, H/2 + 18);
  }
}

function loop(ts) {
  if (!lastTime) lastTime = ts;
  const dt = ts - lastTime;
  lastTime = ts;

  update(dt);
  draw();

  requestAnimationFrame(loop);
}

// controls
function flap() {
  // Ở chế độ Silly Bird, chim tự nhảy nên bỏ qua flap từ người chơi
  if (mode === 'silly') return;

  if (!running && !gameOver) {
    running = true; // start moving on first flap
  }
  if (gameOver) return;
  bird.vy = flapPower;

  // Play flap sound (this is a user gesture, so audio can start/resume here)
  playFlapSound();
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    flap();
  } else if (e.key.toLowerCase() === 'r') {
    reset();
  } else if (mode === 'silly' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    if (e.key === 'ArrowUp') sillyControlUp = true;
    if (e.key === 'ArrowDown') sillyControlDown = true;
  }
});
document.addEventListener('keyup', (e) => {
  if (mode === 'silly' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    if (e.key === 'ArrowUp') sillyControlUp = false;
    if (e.key === 'ArrowDown') sillyControlDown = false;
  }
});
canvas.addEventListener('mousedown', () => flap());
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); flap(); }, {passive:false});

document.getElementById('startBtn').addEventListener('click', () => {
  if (!running && !gameOver) running = true;
  if (gameOver) { reset(); }
});
document.getElementById('modeBtn').addEventListener('click', () => {
  mode = mode === 'classic' ? 'silly' : 'classic';
  reset();
});
document.getElementById('muteBtn').addEventListener('click', () => {
  const b = document.getElementById('muteBtn');
  soundOn = !soundOn;
  b.textContent = soundOn ? '🔊' : '🔇';
});

// allow enabling audio from any first click/tap on the page (some browsers require a user gesture)
document.addEventListener('pointerdown', () => {
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}, { once: true });

reset();
requestAnimationFrame(loop);
