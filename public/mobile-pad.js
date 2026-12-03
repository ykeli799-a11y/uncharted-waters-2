(function () {
  const style = document.createElement('style');
  style.textContent = `
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #000 !important;
      overflow: hidden !important;
      width: 100% !important;
      height: 100% !important;
      min-width: 0 !important;
    }
    body > div:not(:first-child) { display: none !important; }
    body > div:first-child {
      padding: 0 !important;
      margin: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      min-width: 0 !important;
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
    #mobile-gamepad {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 99999;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding: 14px;
      box-sizing: border-box;
      pointer-events: none;
      user-select: none;
      -webkit-user-select: none;
    }
    .dpad-grid { display: grid; grid-template-columns: repeat(3, 50px); grid-template-rows: repeat(3, 50px); gap: 5px; pointer-events: auto; touch-action: none; }
    .pad-btn { background: rgba(30, 41, 59, 0.78); border: 2px solid rgba(255, 255, 255, 0.55); color: white; font-size: 20px; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.5); }
    .pad-btn:active, .pad-btn.active { background: rgba(59, 130, 246, 0.95); transform: scale(0.94); }
    .action-group { display: flex; gap: 10px; align-items: center; pointer-events: auto; touch-action: none; }
    .action-btn { width: 64px; height: 64px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.7); color: white; font-size: 13px; font-weight: bold; line-height: 1.2; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5); }
    .btn-confirm { background: rgba(16, 185, 129, 0.85); }
    .btn-confirm:active { background: rgba(5, 150, 105, 0.98); transform: scale(0.92); }
    .btn-cancel { width: 54px; height: 54px; background: rgba(239, 68, 68, 0.85); }
    .btn-cancel:active { background: rgba(220, 38, 38, 0.98); transform: scale(0.92); }
    .btn-fullscreen { pointer-events: auto; background: rgba(15, 23, 42, 0.8); border: 1px solid rgba(255,255,255,0.45); color: #e2e8f0; padding: 6px 12px; border-radius: 20px; font-size: 12px; }
  `;
  document.head.appendChild(style);

  const pad = document.createElement('div');
  pad.id = 'mobile-gamepad';
  pad.innerHTML = `
    <div class="dpad-grid">
      <button class="pad-btn" data-keys="w,a">↖</button>
      <button class="pad-btn" data-keys="w">▲</button>
      <button class="pad-btn" data-keys="w,d">↗</button>
      <button class="pad-btn" data-keys="a">◀</button>
      <div></div>
      <button class="pad-btn" data-keys="d">▶</button>
      <button class="pad-btn" data-keys="s,a">↙</button>
      <button class="pad-btn" data-keys="s">▼</button>
      <button class="pad-btn" data-keys="s,d">↘</button>
    </div>
    <button class="btn-fullscreen" id="btn-fs">⛶ 全螢幕</button>
    <div class="action-group">
      <button class="action-btn btn-cancel" id="btn-cancel">取消<br>(Esc)</button>
      <button class="action-btn btn-confirm" id="btn-interact">確認<br>/進港</button>
    </div>
  `;
  document.body.appendChild(pad);

  const syncLayout = () => {
    const w = window.visualViewport ? window.visualViewport.width : window.innerWidth;
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    
    pad.style.width = w + 'px';
    pad.style.height = h + 'px';

    const gameEl = document.getElementById('game');
    if (gameEl) {
      const scale = Math.min(w / 1640, h / 800);
      gameEl.style.transform = `scale(${scale})`;
    }
  };
  syncLayout();
  if (window.visualViewport) window.visualViewport.addEventListener('resize', syncLayout);
  window.addEventListener('resize', syncLayout);

  document.getElementById('btn-fs').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').catch(() => {});
        }
      }).catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  const sendKey = (type, key) => {
    document.dispatchEvent(new KeyboardEvent(type, { key: key, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent(type, { key: key, bubbles: true }));
  };

  pad.querySelectorAll('.pad-btn').forEach((btn) => {
    const keys = btn.getAttribute('data-keys').split(',');
    const press = (e) => { e.preventDefault(); btn.classList.add('active'); keys.forEach((k) => sendKey('keydown', k)); };
    const release = (e) => { e.preventDefault(); btn.classList.remove('active'); keys.forEach((k) => sendKey('keyup', k)); };
    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', release, { passive: false });
    btn.addEventListener('touchcancel', release, { passive: false });
    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
  });

  const bindClickKey = (id, keyName) => {
    const el = document.getElementById(id);
    const trigger = (e) => { e.preventDefault(); sendKey('keydown', keyName); setTimeout(() => sendKey('keyup', keyName), 60); };
    el.addEventListener('touchstart', trigger, { passive: false });
    el.addEventListener('mousedown', trigger);
  };

  bindClickKey('btn-interact', 'e');
  bindClickKey('btn-cancel', 'Escape');
})();
