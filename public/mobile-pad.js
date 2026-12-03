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
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
    }
    body > div:not(:first-child) { display: none !important; }
    body > div:first-child {
      padding: 0 !important;
      margin: 0 !important;
      width: 100% !important;
      height: 100% !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      background: #000 !important;
      overflow: hidden !important;
    }
    #game {
      width: 1640px !important;
      height: 800px !important;
      flex-shrink: 0 !important;
      transform-origin: center center !important;
    }
    #mobile-gamepad { position: fixed; bottom: 12px; left: 12px; right: 12px; z-index: 99999; display: flex; justify-content: space-between; align-items: flex-end; pointer-events: none; user-select: none; -webkit-user-select: none; }
    .dpad-grid { display: grid; grid-template-columns: repeat(3, 46px); grid-template-rows: repeat(3, 46px); gap: 4px; pointer-events: auto; touch-action: none; }
    .pad-btn { background: rgba(30, 41, 59, 0.78); border: 2px solid rgba(255, 255, 255, 0.55); color: white; font-size: 18px; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
    .pad-btn:active, .pad-btn.active { background: rgba(59, 130, 246, 0.95); transform: scale(0.94); }
    .action-group { display: flex; gap: 10px; align-items: center; pointer-events: auto; touch-action: none; }
    .action-btn { width: 60px; height: 60px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.7); color: white; font-size: 13px; font-weight: bold; line-height: 1.2; }
    .btn-confirm { background: rgba(16, 185, 129, 0.85); }
    .btn-cancel { width: 50px; height: 50px; background: rgba(239, 68, 68, 0.85); }
    #btn-fs { position: fixed; top: 8px; left: 50%; transform: translateX(-50%); z-index: 99999; background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(255,255,255,0.55); color: #fff; padding: 5px 14px; border-radius: 20px; font-size: 12px; }
  `;
  document.head.appendChild(style);

  // 核心修正：自動計算螢幕長寬比例，把 1640x800 完整縮放塞進畫面中（不裁切船隻與側邊欄）
  const fitGameScreen = () => {
    const g = document.getElementById('game');
    if (!g) return;
    const scaleX = window.innerWidth / 1640;
    const scaleY = window.innerHeight / 800;
    const scale = Math.min(scaleX, scaleY);
    g.style.transform = `scale(${scale})`;
  };
  fitGameScreen();
  window.addEventListener('resize', fitGameScreen);
  document.addEventListener('fullscreenchange', () => setTimeout(fitGameScreen, 100));

  const fsBtn = document.createElement('button');
  fsBtn.id = 'btn-fs';
  fsBtn.textContent = '⛶ 點此全螢幕（隱藏網址列）';
  document.body.appendChild(fsBtn);

  fsBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
        fsBtn.style.display = 'none';
        setTimeout(fitGameScreen, 150);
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
  document.body.appendChild(pad);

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
