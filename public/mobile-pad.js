(function () {
  const style = document.createElement('style');
  style.textContent = `
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #000 !important;
      overflow: hidden !important;
      width: 100vw !important;
      height: 100dvh !important;
      min-width: 0 !important;
      position: relative !important;
    }
    body > div:not(:first-child):not(#mobile-gamepad) { display: none !important; }
    body > div:first-child {
      padding: 0 !important;
      margin: 0 !important;
      width: 100vw !important;
      height: 100dvh !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      background: #000 !important;
    }
    #game {
      width: 1640px !important;
      height: 800px !important;
      flex-shrink: 0 !important;
      transform-origin: center center !important;
    }
    #mobile-gamepad {
      position: fixed !important;
      bottom: 14px !important;
      left: 14px !important;
      right: 14px !important;
      z-index: 2147483647 !important;
      display: flex !important;
      justify-content: space-between !important;
      align-items: flex-end !important;
      pointer-events: none !important;
      user-select: none !important;
      -webkit-user-select: none !important;
    }
    .dpad-grid { display: grid; grid-template-columns: repeat(3, 48px); grid-template-rows: repeat(3, 48px); gap: 5px; pointer-events: auto; touch-action: none; }
    .pad-btn { background: rgba(30, 41, 59, 0.8); border: 2px solid rgba(255, 255, 255, 0.6); color: white; font-size: 19px; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
    .pad-btn:active, .pad-btn.active { background: rgba(59, 130, 246, 0.95); transform: scale(0.94); }
    .action-group { display: flex; gap: 10px; align-items: center; pointer-events: auto; touch-action: none; }
    .action-btn { width: 62px; height: 62px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.75); color: white; font-size: 13px; font-weight: bold; line-height: 1.2; }
    .btn-confirm { background: rgba(16, 185, 129, 0.88); }
    .btn-cancel { width: 52px; height: 52px; background: rgba(239, 68, 68, 0.88); }
    #btn-fs {
      position: fixed !important;
      top: 10px !important;
      left: 50% !important;
      transform: translateX(-50%) !important;
      z-index: 2147483647 !important;
      background: rgba(15, 23, 42, 0.88);
      border: 1px solid rgba(255,255,255,0.6);
      color: #fff;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 12px;
      pointer-events: auto !important;
    }
  `;
  document.head.appendChild(style);

  const fitGameScreen = () => {
    const g = document.getElementById('game');
    if (!g) return;
    const w = document.documentElement.clientWidth || window.innerWidth;
    const h = document.documentElement.clientHeight || window.innerHeight;
    g.style.transform = `scale(${Math.min(w / 1640, h / 800)})`;
  };
  fitGameScreen();
  setInterval(fitGameScreen, 500);

  const fsBtn = document.createElement('button');
  fsBtn.id = 'btn-fs';
  fsBtn.textContent = '⛶ 點此全螢幕';
  document.documentElement.appendChild(fsBtn);

  fsBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
        fsBtn.style.display = 'none';
        setTimeout(fitGameScreen, 200);
      }).catch(() => {});
    }
  });

  const pad = document.createElement('div');
  pad.id = 'mobile-gamepad';
  pad.innerHTML = `
    <div class="dpad-grid">
      <button class="pad-btn" data-keys="w,a">↖</button><button class="pad-btn" data-keys="w">▲</button><button class="pad-btn" data-keys="w,d">↗</button>
      <button class="pad-btn" data-keys="a">◀</button><div></div><button class="pad-btn" data-keys="d">▶</button>
      <button class="pad-btn" data-keys="s,a">↙</button><button class="pad-btn" data-keys="s">▼</button><button class="pad-btn" data-keys="s,d">↘</button>
    </div>
    <div class="action-group">
      <button class="action-btn btn-cancel" id="btn-cancel">取消<br>(Esc)</button>
      <button class="action-btn btn-confirm" id="btn-interact">確認<br>/進港</button>
    </div>
  `;
  document.documentElement.appendChild(pad);

  const sendKey = (t, k) => {
    document.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true }));
  };
  pad.querySelectorAll('.pad-btn').forEach((b) => {
    const ks = b.getAttribute('data-keys').split(',');
    const on = (e) => { e.preventDefault(); b.classList.add('active'); ks.forEach((k) => sendKey('keydown', k)); };
    const off = (e) => { e.preventDefault(); b.classList.remove('active'); ks.forEach((k) => sendKey('keyup', k)); };
    b.addEventListener('touchstart', on, { passive: false });
    b.addEventListener('touchend', off, { passive: false });
    b.addEventListener('touchcancel', off, { passive: false });
  });
  const bind = (id, k) => {
    document.getElementById(id).addEventListener('touchstart', (e) => {
      e.preventDefault(); sendKey('keydown', k); setTimeout(() => sendKey('keyup', k), 60);
    }, { passive: false });
  };
  bind('btn-interact', 'e');
  bind('btn-cancel', 'Escape');
})();
