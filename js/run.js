(() => {
  const canvas = document.getElementById('run-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const scoreEl = document.getElementById('run-score');
  const coinsEl = document.getElementById('run-coins');
  const distEl = document.getElementById('run-dist');
  const threatEl = document.getElementById('run-threat');
  const overlay = document.getElementById('run-overlay');
  const startBtn = document.getElementById('run-start');
  const restartBtn = document.getElementById('run-restart');
  const startOverlayBtn = document.getElementById('run-start-overlay');
  const mobile = document.getElementById('run-mobile');

  const W = canvas.width;
  const H = canvas.height;
  const horizonY = H * 0.34;
  const roadBottomY = H * 0.94;
  // Камера строго сзади: симметричная перспектива без бокового смещения
  const vpX = W * 0.5;
  const topT = 0.16;
  const laneBottom = [W * 0.20, W * 0.50, W * 0.80];
  const laneTop = laneBottom.map((x) => vpX + (x - vpX) * topT);

  const palpiImg = new Image();
  palpiImg.src = '../img/palpi.png';
  let palpiReady = false;
  palpiImg.onload = () => { palpiReady = true; };

  const earImg = new Image();
  earImg.src = '../img/ushi1.png';
  let earReady = false;
  earImg.onload = () => { earReady = true; };

  const state = {
    running: false,
    gameOver: false,
    score: 0,
    coins: 0,
    dist: 0,
    speed: 0.42, // t units per second
    spawnTimer: 0,
    coinTimer: 0,
    hits: 0, // 3 = caught
    threat: 0, // 0 far, 1 close, 2 very close
    lane: 1,
    jumping: false,
    jumpT: 0,
    jumpVel: 0,
    items: [], // {lane, t, type:'obstacle'|'coin'}
    msg: '',
    msgTimer: 0,
  };

  function reset() {
    state.running = false;
    state.gameOver = false;
    state.score = 0;
    state.coins = 0;
    state.dist = 0;
    state.speed = 0.42;
    state.spawnTimer = 0.4;
    state.coinTimer = 0.2;
    state.hits = 0;
    state.threat = 0;
    state.lane = 1;
    state.jumping = false;
    state.jumpT = 0;
    state.jumpVel = 0;
    state.items = [];
    state.msg = '';
    state.msgTimer = 0;
    syncHud();
  }

  function syncHud() {
    scoreEl.textContent = String(Math.floor(state.score));
    coinsEl.textContent = String(state.coins);
    distEl.textContent = String(Math.floor(state.dist));
    const labels = ['ДАЛЕКО', 'БЛИЗКО', 'ДЫШИТ В СПИНУ'];
    threatEl.textContent = labels[state.threat] || 'ДАЛЕКО';
    threatEl.style.color = state.threat >= 2 ? '#ff4545' : state.threat === 1 ? '#ffb347' : '#fff';
  }

  function persp(t) {
    // Нелинейная перспектива: далеко объекты движутся медленно, у камеры — быстрее
    const clamped = Math.max(0, Math.min(1.2, t));
    return clamped * clamped;
  }
  function laneX(lane, t) {
    const p = persp(t);
    return laneTop[lane] + (laneBottom[lane] - laneTop[lane]) * p;
  }
  function laneY(t) {
    const p = persp(t);
    return horizonY + (roadBottomY - horizonY) * p;
  }
  function scaleAt(t) {
    const p = persp(t);
    return 0.10 + p * 1.05;
  }

  function spawnObstacle() {
    const lane = Math.floor(Math.random() * 3);
    state.items.push({ lane, t: 0.05, type: 'obstacle' });
    // sometimes spawn a second
    if (Math.random() < 0.25) {
      let lane2 = Math.floor(Math.random() * 3);
      if (lane2 !== lane) state.items.push({ lane: lane2, t: 0.05, type: 'obstacle' });
    }
  }

  function spawnCoin() {
    const lane = Math.floor(Math.random() * 3);
    // small line of coins
    const count = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      state.items.push({ lane, t: 0.05 - i * 0.08, type: 'coin' });
    }
  }

  function start() {
    reset();
    state.running = true;
    overlay.classList.add('hidden');
  }

  function endGame() {
    state.running = false;
    state.gameOver = true;
    overlay.classList.remove('hidden');
    overlay.innerHTML = `
      <div class="badge">ПОЙМАЛИ</div>
      <h2>ПАЛПИ ТЕБЯ ДОГНАЛ</h2>
      <p>Счёт: <strong style="color:#fff">${Math.floor(state.score)}</strong> · Чекунчики: <strong style="color:#fff">${state.coins}</strong> · Дистанция: <strong style="color:#fff">${Math.floor(state.dist)} м</strong></p>
      <button class="btn-primary" id="run-start-overlay">ЕЩЁ РАЗ</button>
    `;
    const btn = document.getElementById('run-start-overlay');
    if (btn) btn.addEventListener('click', start);

    // reward: small bonus to bank for coins (1 per 5 coins)
    if (state.coins >= 5 && window.ushiBank) {
      const bonus = Math.floor(state.coins / 5);
      window.ushiBank.add(bonus);
      if (window.ushiLogs) {
        window.ushiLogs.add('chekun', `PALPI RUN: бонус +${bonus} чек.`, `Игрок убежал на ${Math.floor(state.dist)} м, собрал ${state.coins} чекунчиков. Бонус: +${bonus}.`, 'LOW');
      }
      // show note in overlay
      const p = overlay.querySelector('p');
      if (p) p.innerHTML += `<br><span style="color:#7CFF9B">Бонус в банк: +${bonus} чек.</span>`;
    } else if (window.ushiLogs && state.dist > 50) {
      window.ushiLogs.add('alert', 'PALPI RUN: Палпи догнал оператора', `Забег завершён. Дистанция: ${Math.floor(state.dist)} м, чекунчики: ${state.coins}.`, 'MEDIUM');
    }
  }

  function moveLeft() { if (state.running && state.lane > 0) state.lane -= 1; }
  function moveRight() { if (state.running && state.lane < 2) state.lane += 1; }
  function jump() {
    if (!state.running || state.jumping) return;
    state.jumping = true;
    state.jumpVel = 7.8;
    state.jumpT = 0;
  }

  // Input
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'KeyA', 'KeyD', 'KeyW'].includes(e.code)) {
      if (state.running) e.preventDefault();
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveLeft();
    if (e.code === 'ArrowRight' || e.code === 'KeyD') moveRight();
    if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') jump();
    if ((e.code === 'Enter' || e.code === 'Space') && !state.running && !state.gameOver) start();
  });

  // Mobile buttons
  if (mobile) {
    mobile.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'left') moveLeft();
      if (act === 'right') moveRight();
      if (act === 'jump') jump();
    });
  }

  // Swipe
  let touchStart = null;
  canvas.addEventListener('touchstart', (e) => {
    if (!e.changedTouches[0]) return;
    touchStart = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
  }, { passive: true });
  canvas.addEventListener('touchend', (e) => {
    if (!touchStart || !e.changedTouches[0]) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    if (Math.max(ax, ay) < 20) { jump(); return; }
    if (ax > ay) {
      if (dx > 0) moveRight(); else moveLeft();
    } else {
      if (dy < 0) jump();
    }
  }, { passive: true });

  if (startBtn) startBtn.addEventListener('click', start);
  if (restartBtn) restartBtn.addEventListener('click', start);
  if (startOverlayBtn) startOverlayBtn.addEventListener('click', start);

  function update(dt) {
    if (!state.running) return;

    state.speed = Math.min(1.05, state.speed + dt * 0.008);
    state.dist += state.speed * dt * 60;
    state.score += dt * 10 * (1 + state.speed);

    // jump
    if (state.jumping) {
      state.jumpVel -= dt * 22;
      state.jumpT += state.jumpVel * dt;
      if (state.jumpT <= 0) {
        state.jumpT = 0;
        state.jumping = false;
        state.jumpVel = 0;
      }
    }

    // spawn
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      const gap = Math.max(0.55, 1.15 - state.speed * 0.45);
      state.spawnTimer = gap + Math.random() * 0.35;
    }
    state.coinTimer -= dt;
    if (state.coinTimer <= 0) {
      spawnCoin();
      state.coinTimer = 0.7 + Math.random() * 0.8;
    }

    // move items
    for (const it of state.items) {
      it.t += state.speed * dt;
    }

    // collisions
    for (const it of state.items) {
      if (it.dead) continue;
      if (it.t > 0.82 && it.t < 1.02 && it.lane === state.lane) {
        if (it.type === 'coin') {
          // coins can be collected in air too
          if (it.t > 0.86 && it.t < 0.99) {
            it.dead = true;
            state.coins += 1;
            state.score += 25;
            state.msg = '+1 чекунчик';
            state.msgTimer = 0.5;
          }
        } else if (it.type === 'obstacle') {
          if (!state.jumping || state.jumpT < 0.18) {
            it.dead = true;
            state.hits += 1;
            state.threat = Math.min(2, state.hits - 0); // 1 hit -> close, 2 -> very close, 3 -> caught
            state.speed = Math.max(0.35, state.speed - 0.12);
            state.msg = state.hits >= 3 ? 'ПАЛПИ ПОЙМАЛ!' : 'УДАР! Палпи ближе!';
            state.msgTimer = 0.8;
            if (window.ushiLogs && state.hits === 1) {
              window.ushiLogs.add('alert', 'PALPI RUN: Палпи приблизился', 'Игрок врезался в препятствие. Палпи сокращает дистанцию.', 'MEDIUM');
            }
            if (state.hits >= 3) {
              endGame();
              return;
            }
          }
        }
      }
    }

    // cleanup
    state.items = state.items.filter((it) => !it.dead && it.t < 1.2);

    if (state.msgTimer > 0) {
      state.msgTimer -= dt;
      if (state.msgTimer <= 0) state.msg = '';
    }

    syncHud();
  }

  function drawRoad() {
    // background
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#12080a');
    g.addColorStop(0.35, '#1a0d0f');
    g.addColorStop(1, '#0a0a0a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // ceiling glow
    ctx.fillStyle = 'rgba(217, 43, 43, 0.08)';
    ctx.fillRect(0, 0, W, horizonY + 20);

    // road
    ctx.beginPath();
    ctx.moveTo(laneTop[0] - 80, horizonY);
    ctx.lineTo(laneTop[2] + 80, horizonY);
    ctx.lineTo(laneBottom[2] + 140, roadBottomY);
    ctx.lineTo(laneBottom[0] - 140, roadBottomY);
    ctx.closePath();
    ctx.fillStyle = '#141414';
    ctx.fill();

    // lane lines
    for (let i = 0; i < 3; i++) {
      const t = i / 2;
      const xTop = laneTop[0] + (laneTop[2] - laneTop[0]) * t;
      const xBottom = laneBottom[0] + (laneBottom[2] - laneBottom[0]) * t;
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xTop, horizonY);
      ctx.lineTo(xBottom, roadBottomY);
      ctx.stroke();
    }

    // borders
    ctx.strokeStyle = 'rgba(217,43,43,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(laneTop[0] - 80, horizonY);
    ctx.lineTo(laneBottom[0] - 140, roadBottomY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(laneTop[2] + 80, horizonY);
    ctx.lineTo(laneBottom[2] + 140, roadBottomY);
    ctx.stroke();

    // moving stripes
    const tOffset = (performance.now() / 1000 * state.speed * 0.8) % 0.2;
    for (let lane = 0; lane < 3; lane++) {
      for (let k = 0; k < 6; k++) {
        const t = (k * 0.2 + tOffset);
        if (t < 0.05 || t > 1) continue;
        const x = laneX(lane, t);
        const y = laneY(t);
        const s = scaleAt(t);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x - 4 * s, y - 18 * s, 8 * s, 36 * s);
      }
    }
  }

  function drawItem(it) {
    const t = Math.max(0, Math.min(1.1, it.t));
    const x = laneX(it.lane, t);
    const y = laneY(t);
    const s = scaleAt(t);

    if (it.type === 'coin') {
      const r = 14 * s;
      ctx.beginPath();
      ctx.arc(x, y - r - 10 * s, r, 0, Math.PI * 2);
      ctx.fillStyle = '#f2c14e';
      ctx.fill();
      ctx.strokeStyle = '#ffe08a';
      ctx.lineWidth = 2 * s;
      ctx.stroke();
      ctx.fillStyle = '#7a4f00';
      ctx.font = `${Math.max(8, 14 * s)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Ч', x, y - r - 10 * s + 1);
    } else {
      // obstacle: ухо (ushi1.png)
      const size = 78 * s;
      const drawY = y - size;
      if (earReady) {
        ctx.save();
        ctx.drawImage(earImg, x - size / 2, drawY, size, size);
        ctx.restore();
      } else {
        ctx.fillStyle = '#8f1d1d';
        ctx.fillRect(x - size / 2, drawY, size, size);
      }
    }
  }

  function drawPlayer() {
    const t = 0.96;
    const x = laneX(state.lane, t);
    const y = laneY(t);
    const s = scaleAt(t);
    const jumpY = state.jumpT * 22 * s;
    const w = 52 * s;
    const h = 76 * s;
    const py = y - h - jumpY;

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y - 6 * s, 28 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // body
    ctx.fillStyle = '#e6e6e6';
    ctx.fillRect(x - w / 2, py + 20 * s, w, h - 20 * s);
    // head
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(x - w * 0.35, py, w * 0.7, 26 * s);
    // ears (ushi vibe)
    ctx.fillStyle = '#ffb3b3';
    ctx.fillRect(x - w * 0.42, py - 14 * s, 10 * s, 18 * s);
    ctx.fillRect(x + w * 0.42 - 10 * s, py - 14 * s, 10 * s, 18 * s);
    // eye visor
    ctx.fillStyle = '#d92b2b';
    ctx.fillRect(x - w * 0.25, py + 9 * s, w * 0.5, 6 * s);
    // legs
    ctx.fillStyle = '#bdbdbd';
    ctx.fillRect(x - 18 * s, py + h - 10 * s, 12 * s, 18 * s);
    ctx.fillRect(x + 6 * s, py + h - 10 * s, 12 * s, 18 * s);
  }

  function drawPalpiChaser() {
    // Палпи преследует сзади-сбоку: показываем его у левого края, не перекрывая игрока на дороге
    const closeness = state.hits; // 0..3
    const size = 110 + closeness * 45;
    const x = 90 + closeness * 35; // выдвигается ближе к дороге при угрозе
    const y = H - 20 + (2 - closeness) * 10;

    // danger aura
    ctx.fillStyle = `rgba(217,43,43,${0.06 + closeness * 0.07})`;
    ctx.beginPath();
    ctx.arc(x, y - size * 0.4, size * 0.8, 0, Math.PI * 2);
    ctx.fill();

    if (palpiReady) {
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.drawImage(palpiImg, x - size / 2, y - size, size, size);
      ctx.restore();
    } else {
      ctx.fillStyle = '#d92b2b';
      ctx.fillRect(x - size / 2, y - size, size, size);
    }

    // подпись
    ctx.fillStyle = '#ff7b7b';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ПАЛПИ', x, y - size - 8);

    // линия "дистанции" до игрока
    const playerX = laneX(state.lane, 0.96);
    ctx.strokeStyle = `rgba(255,69,69,${0.12 + closeness * 0.12})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x + size * 0.35, y - size * 0.45);
    ctx.lineTo(playerX - 30, laneY(0.96) - 40);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawHudOverlay() {
    if (state.msg) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(W / 2 - 180, 18, 360, 36);
      ctx.strokeStyle = 'rgba(217,43,43,0.6)';
      ctx.strokeRect(W / 2 - 180, 18, 360, 36);
      ctx.fillStyle = '#fff';
      ctx.font = '18px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.msg, W / 2, 36);
    }

    // hit hearts/markers
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a0a0a0';
    ctx.font = '14px monospace';
    ctx.fillText(`УДАРЫ: ${state.hits}/3`, W - 16, 28);
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    drawRoad();

    // draw items sorted by t (far first)
    const sorted = [...state.items].sort((a, b) => a.t - b.t);
    for (const it of sorted) {
      if (it.t < 0) continue;
      drawItem(it);
    }

    drawPalpiChaser();
    drawPlayer();
    drawHudOverlay();

    // vignette
    const vg = ctx.createRadialGradient(W / 2, H * 0.7, H * 0.2, W / 2, H * 0.6, H * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  let last = 0;
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // initial draw
  reset();
  render();
  requestAnimationFrame(loop);

  // expose for console fun
  window.ushiRun = { start, reset };
})();
