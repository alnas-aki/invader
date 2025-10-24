// 超シンプル インベーダー風ゲーム
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  // UI
  const scoreEl = document.getElementById('score');
  const livesEl = document.getElementById('lives');
  const startBtn = document.getElementById('startBtn');

  const W = canvas.width;
  const H = canvas.height;

  // Game state
  let player, bullets, enemies, enemyDirection, enemySpeed, lastShot, score, lives, running, gameOver;

  function reset() {
    player = { x: W / 2, y: H - 40, w: 40, h: 12, speed: 4 };
    bullets = []; // player bullets
    enemies = [];
    const rows = 4, cols = 8;
    const marginX = 40, marginY = 40;
    const spacingX = (W - marginX * 2) / cols;
    const spacingY = 36;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        enemies.push({
          x: marginX + c * spacingX + spacingX / 4,
          y: marginY + r * spacingY,
          w: 30,
          h: 18,
          alive: true,
          row: r,
          col: c
        });
      }
    }
    enemyDirection = 1; // 1: right, -1: left
    enemySpeed = 0.3; // base speed
    lastShot = 0;
    score = 0;
    lives = 3;
    running = false;
    gameOver = false;
    updateUI();
  }

  function start() {
    reset();
    running = true;
    loop();
  }

  function updateUI() {
    scoreEl.textContent = `Score: ${score}`;
    livesEl.textContent = `Lives: ${lives}`;
  }

  // input
  const keys = {};
  window.addEventListener('keydown', e => {
    keys[e.key] = true;
    // prevent scrolling on space
    if ([' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
  });
  window.addEventListener('keyup', e => keys[e.key] = false);

  // shooting
  function playerShoot() {
    const now = performance.now();
    if (now - lastShot < 300) return; // fire rate
    bullets.push({ x: player.x, y: player.y - 10, r: 4, vy: -6 });
    lastShot = now;
  }

  // collision helpers
  function rectIntersect(a, b) {
    return !(a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h);
  }

  function update(dt) {
    if (!running) return;

    // player movement
    if (keys['ArrowLeft'] || keys['a']) player.x -= player.speed;
    if (keys['ArrowRight'] || keys['d']) player.x += player.speed;
    player.x = Math.max(player.w / 2, Math.min(W - player.w / 2, player.x));

    if (keys[' '] || keys['Spacebar'] || keys['Space']) playerShoot();

    // update bullets
    bullets.forEach(b => b.y += b.vy);
    bullets = bullets.filter(b => b.y > -10);

    // enemies movement: find bounds
    let leftMost = Infinity, rightMost = -Infinity;
    enemies.forEach(e => {
      if (!e.alive) return;
      leftMost = Math.min(leftMost, e.x);
      rightMost = Math.max(rightMost, e.x + e.w);
    });
    // change direction if hit edges
    if (leftMost <= 8 && enemyDirection === -1) {
      enemyDirection = 1;
      enemies.forEach(e => e.y += 12); // descend
      enemySpeed *= 1.02;
    } else if (rightMost >= W - 8 && enemyDirection === 1) {
      enemyDirection = -1;
      enemies.forEach(e => e.y += 12);
      enemySpeed *= 1.02;
    }

    // move enemies
    enemies.forEach(e => {
      if (!e.alive) return;
      e.x += enemyDirection * (enemySpeed + 0.05 * e.row) * dt * 60; // slightly faster for lower rows
    });

    // bullets vs enemies
    bullets.forEach(b => {
      enemies.forEach(e => {
        if (!e.alive) return;
        const rectB = { x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 };
        const rectE = { x: e.x, y: e.y, w: e.w, h: e.h };
        if (rectIntersect(rectB, rectE)) {
          e.alive = false;
          b._hit = true;
          score += 10 + (3 - e.row) * 5;
          updateUI();
        }
      });
    });
    bullets = bullets.filter(b => !b._hit);

    // enemies reach player
    const aliveEnemies = enemies.filter(e => e.alive);
    for (const e of aliveEnemies) {
      if (e.y + e.h >= player.y - 6) {
        // enemy reached too low
        lives = 0;
        updateUI();
        endGame(false);
        return;
      }
    }

    // win check
    if (aliveEnemies.length === 0) {
      endGame(true);
      return;
    }
  }

  function endGame(win) {
    running = false;
    gameOver = true;
    const msg = win ? `You win! Score: ${score}` : `Game Over. Score: ${score}`;
    // show a simple overlay text on canvas
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(msg, W / 2, H / 2 - 10);
    ctx.font = '14px sans-serif';
    ctx.fillText('Press Start/Restart to play again', W / 2, H / 2 + 20);
  }

  function draw() {
    // background
    ctx.clearRect(0, 0, W, H);
    // stars (simple static)
    ctx.fillStyle = '#071a2a';
    ctx.fillRect(0, 0, W, H);

    // draw player
    ctx.save();
    ctx.translate(player.x, player.y);
    // ship body
    ctx.fillStyle = '#9fe8c9';
    ctx.beginPath();
    ctx.moveTo(-player.w / 2, 0);
    ctx.lineTo(player.w / 2, 0);
    ctx.lineTo(0, -player.h - 8);
    ctx.closePath();
    ctx.fill();
    // cockpit
    ctx.fillStyle = '#062f2a';
    ctx.fillRect(-6, -player.h - 6, 12, 6);
    ctx.restore();

    // bullets
    ctx.fillStyle = '#eafcff';
    bullets.forEach(b => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // enemies
    enemies.forEach(e => {
      if (!e.alive) return;
      // simple block enemy with "eyes"
      ctx.fillStyle = '#ff9aa2';
      ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = '#3b0b0f';
      ctx.fillRect(e.x + 4, e.y + 4, 6, 4);
      ctx.fillRect(e.x + e.w - 10, e.y + 4, 6, 4);
    });

    // HUD minimal (already in UI, but keep score at top-left)
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(8, 8, 120, 28);
    ctx.fillStyle = '#dffbf2';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${score}`, 14, 28);
  }

  let lastTime = 0;
  function loop(now = 0) {
    const dt = Math.min(1, (now - lastTime) / 1000);
    lastTime = now;
    if (running) {
      update(dt);
      draw();
      requestAnimationFrame(loop);
    } else {
      if (!gameOver) {
        draw(); // initial frame
      }
    }
  }

  // small touch: when enemies are many, speed scale
  function adjustEnemySpeed() {
    const aliveCount = enemies.filter(e => e.alive).length || 1;
    enemySpeed = 0.12 + (32 / aliveCount) * 0.02;
  }

  // start button
  startBtn.addEventListener('click', () => {
    start();
  });

  // init
  reset();
  draw();

  // simple interval to slightly update enemy speed curve
  setInterval(() => {
    if (running) adjustEnemySpeed();
  }, 1000);

  // keep canvas crisp on non-1 DPR
  (function fixDPR() {
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = canvas.width + 'px';
    canvas.style.height = canvas.height + 'px';
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  })();
})();
