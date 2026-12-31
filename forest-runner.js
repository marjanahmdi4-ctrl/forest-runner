const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const WIDTH = 900;
const HEIGHT = 500;
canvas.width = WIDTH;
canvas.height = HEIGHT;

const keys = new Set();
window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' ', 'w', 'W', 'a', 'A', 'd', 'D'].includes(event.key)) {
    event.preventDefault();
  }
  keys.add(event.key.toLowerCase());
  if ((event.key === 'r' || event.key === 'R') && gameOver) restart();
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

canvas.addEventListener('pointerdown', () => {
  if (gameOver) restart();
  else keys.add('jump');
});
canvas.addEventListener('pointerup', () => keys.delete('jump'));

let player;
let enemies = [];
let particles = [];
let clouds = [];
let score = 0;
let lives = 5;
let energy = 100;
let elapsed = 0;
let spawnTimer = 0;
let gameOver = false;
let lastTime = 0;
let cameraX = 0;

function restart() {
  player = { x: 115, y: 403, width: 54, height: 42, vy: 0, speed: 5.8, onGround: true, roll: false, runFrame: 0 };
  enemies = [];
  particles = [];
  clouds = [
    { x: 150, y: 105, scale: 1 }, { x: 430, y: 145, scale: 0.75 },
    { x: 720, y: 80, scale: 1.2 }, { x: 980, y: 130, scale: 0.9 }
  ];
  score = 0;
  lives = 5;
  energy = 100;
  elapsed = 0;
  spawnTimer = 0;
  gameOver = false;
  lastTime = performance.now();
}

function intersects(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
         a.y < b.y + b.height && a.y + a.height > b.y;
}

function spawnEnemy() {
  const roll = Math.random();
  if (roll < 0.42) {
    enemies.push({ type: 'spider', x: WIDTH + 30, y: 290 - Math.random() * 170, width: 38, height: 30, speed: 2.5, phase: Math.random() * 6 });
  } else if (roll < 0.72) {
    enemies.push({ type: 'ghost', x: WIDTH + 30, y: 150 + Math.random() * 160, width: 44, height: 38, speed: 3.5 + Math.random() * 1.5, phase: Math.random() * 6 });
  } else {
    enemies.push({ type: 'zombie', x: WIDTH + 30, y: 403 - 68, width: 46, height: 68, speed: 2.8 + score * 0.015 });
  }
}

function burst(x, y, color = '#93e4ff') {
  for (let i = 0; i < 12; i++) {
    particles.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.8) * 5, life: 35, color });
  }
}

function update(delta) {
  if (gameOver) return;

  elapsed += delta;
  cameraX += 1.25 * (delta / 16.67);
  player.runFrame += 0.18 * (delta / 16.67);

  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  if (left) player.x -= player.speed * (delta / 16.67);
  if (right) player.x += player.speed * (delta / 16.67);
  player.x = Math.max(20, Math.min(WIDTH - player.width - 20, player.x));

  const wantsJump = keys.has('arrowup') || keys.has('w') || keys.has('jump');
  if (wantsJump && player.onGround) {
    player.vy = -15.5;
    player.onGround = false;
  }

  player.y += player.vy * (delta / 16.67);
  player.vy += 0.82 * (delta / 16.67);
  if (player.y >= 403) {
    player.y = 403;
    player.vy = 0;
    player.onGround = true;
  }

  player.roll = (keys.has(' ') && energy > 0.5) || false;
  if (player.roll) energy = Math.max(0, energy - 0.55 * (delta / 16.67));
  else energy = Math.min(100, energy + 0.16 * (delta / 16.67));

  spawnTimer -= delta;
  if (spawnTimer <= 0) {
    spawnEnemy();
    spawnTimer = Math.max(650, 1450 - score * 14);
  }

  enemies.forEach((enemy) => {
    enemy.x -= enemy.speed * (delta / 16.67);
    if (enemy.type === 'spider') {
      enemy.phase += 0.04 * (delta / 16.67);
      enemy.y += Math.sin(enemy.phase) * 1.2 * (delta / 16.67);
    }
    if (enemy.type === 'ghost') {
      enemy.phase += 0.07 * (delta / 16.67);
      enemy.y += Math.sin(enemy.phase) * 1.5 * (delta / 16.67);
    }

    if (intersects(player, enemy)) {
      enemy.dead = true;
      if (player.roll) {
        score++;
        energy = Math.min(100, energy + 8);
        burst(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
      } else {
        lives--;
        burst(player.x + player.width / 2, player.y + player.height / 2, '#ff88aa');
        if (lives <= 0) gameOver = true;
      }
    }
  });
  enemies = enemies.filter((enemy) => enemy.x + enemy.width > -40 && !enemy.dead);

  particles.forEach((particle) => {
    particle.x += particle.vx * (delta / 16.67);
    particle.y += particle.vy * (delta / 16.67);
    particle.vy += 0.12 * (delta / 16.67);
    particle.life -= delta / 16.67;
  });
  particles = particles.filter((particle) => particle.life > 0);

  clouds.forEach((cloud) => {
    cloud.x -= 0.12 * (delta / 16.67);
    if (cloud.x < -140) cloud.x = WIDTH + 120;
  });
}

function drawCloud(cloud) {
  ctx.save();
  ctx.translate(cloud.x, cloud.y);
  ctx.scale(cloud.scale, cloud.scale);
  ctx.fillStyle = 'rgba(142, 166, 207, 0.24)';
  ctx.beginPath();
  ctx.arc(0, 18, 28, 0, Math.PI * 2);
  ctx.arc(36, 10, 38, 0, Math.PI * 2);
  ctx.arc(76, 20, 29, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTree(x, height, back = false) {
  const base = 445;
  ctx.fillStyle = back ? '#1a2238' : '#111727';
  for (let tier = 0; tier < 3; tier++) {
    const y = base - height + tier * 38;
    const spread = 35 + tier * 9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - spread, y + 68);
    ctx.lineTo(x + spread, y + 68);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPlayer() {
  ctx.save();
  if (player.roll) {
    ctx.strokeStyle = '#7be3ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(player.x + 27, player.y + 21, 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(player.x, player.y + 12, 38, 22, 8);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(player.x + 38, player.y + 14, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(player.x + 42, player.y + 12, 12, 8);

  ctx.fillStyle = '#cfd8e8';
  ctx.beginPath();
  ctx.ellipse(player.x + 31, player.y + 15, 4, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(player.x - 8, player.y + 10, 10, 5);

  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(player.x + 41, player.y + 11, 2, 0, Math.PI * 2);
  ctx.arc(player.x + 53, player.y + 14, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  const swing = player.onGround ? Math.sin(player.runFrame) * 6 : 0;
  ctx.fillRect(player.x + 6 + swing, player.y + 32, 6, 10);
  ctx.fillRect(player.x + 26 - swing, player.y + 32, 6, 10);
  ctx.restore();
}

function drawEnemy(enemy) {
  ctx.save();
  if (enemy.type === 'spider') {
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath();
    ctx.moveTo(enemy.x + 19, 0);
    ctx.lineTo(enemy.x + 19, enemy.y);
    ctx.stroke();
    ctx.fillStyle = '#e6ecf5';
    ctx.beginPath();
    ctx.arc(enemy.x + 19, enemy.y + 15, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141a29';
    ctx.fillRect(enemy.x + 14, enemy.y + 13, 3, 3);
    ctx.fillRect(enemy.x + 21, enemy.y + 13, 3, 3);
  } else if (enemy.type === 'ghost') {
    ctx.fillStyle = '#f4f6fb';
    ctx.beginPath();
    ctx.arc(enemy.x + 22, enemy.y + 16, 16, Math.PI, 0);
    ctx.lineTo(enemy.x + 38, enemy.y + 34);
    ctx.lineTo(enemy.x + 6, enemy.y + 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#141a29';
    ctx.beginPath();
    ctx.arc(enemy.x + 15, enemy.y + 16, 2.5, 0, Math.PI * 2);
    ctx.arc(enemy.x + 25, enemy.y + 16, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#f2f5fa';
    ctx.beginPath();
    ctx.arc(enemy.x + 23, enemy.y + 14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(enemy.x + 13, enemy.y + 26, 20, 26);
    ctx.fillRect(enemy.x - 4, enemy.y + 28, 22, 6);
    ctx.fillRect(enemy.x - 2, enemy.y + 37, 20, 6);
    ctx.fillRect(enemy.x + 13, enemy.y + 52, 7, 16);
    ctx.fillRect(enemy.x + 26, enemy.y + 52, 7, 16);
  }
  ctx.restore();
}

function draw() {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#182238');
  sky.addColorStop(1, '#36466b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  clouds.forEach(drawCloud);

  for (let i = -1; i < 12; i++) {
    const x = i * 95 - (cameraX * 0.35) % 95;
    drawTree(x, 150 + (i % 3) * 55, true);
  }
  for (let i = -1; i < 14; i++) {
    const x = i * 75 - (cameraX * 0.7) % 75;
    drawTree(x, 130 + (i % 4) * 35, false);
  }

  ctx.fillStyle = '#0c101c';
  ctx.fillRect(0, 445, WIDTH, 55);

  drawPlayer();
  enemies.forEach(drawEnemy);

  particles.forEach((particle) => {
    ctx.globalAlpha = Math.min(1, particle.life / 20);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, 3, 3);
  });
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px "Segoe UI", sans-serif';
  ctx.fillText(`SCORE  ${String(score).padStart(2, '0')}`, 28, 38);
  ctx.fillText(`LIVES  ${lives}`, 28, 66);

  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.fillRect(WIDTH - 180, 24, 150, 12);
  ctx.fillStyle = '#79daf2';
  ctx.fillRect(WIDTH - 180, 24, 150 * (energy / 100), 12);
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.strokeRect(WIDTH - 180, 24, 150, 12);

  ctx.textAlign = 'right';
  ctx.font = '600 13px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillText('ARROWS / WASD  •  SPACE TO ROLL', WIDTH - 28, 58);
  ctx.textAlign = 'left';

  if (gameOver) {
    ctx.fillStyle = 'rgba(8, 11, 20, 0.76)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 54px "Segoe UI", sans-serif';
    ctx.fillText('GAME OVER', WIDTH / 2, HEIGHT / 2 - 22);
    ctx.font = '600 20px "Segoe UI", sans-serif';
    ctx.fillText(`Score: ${score}  •  Press R or tap to restart`, WIDTH / 2, HEIGHT / 2 + 28);
    ctx.textAlign = 'left';
  }
}

function loop(timestamp) {
  const delta = Math.min(33, timestamp - lastTime || 16.67);
  update(delta);
  draw();
  requestAnimationFrame(loop);
}

restart();
requestAnimationFrame(loop);
