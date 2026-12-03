(function () {
  // 1. 建立手把外觀樣式
  const style = document.createElement('style');
  style.textContent = `
    #mobile-gamepad { position: fixed; bottom: 24px; left: 24px; right: 24px; z-index: 9999; display: flex; justify-content: space-between; align-items: flex-end; pointer-events: none; user-select: none; -webkit-user-select: none; }
    .dpad-grid { display: grid; grid-template-columns: repeat(3, 56px); grid-template-rows: repeat(3, 56px); gap: 6px; pointer-events: auto; touch-action: none; }
    .pad-btn { background: rgba(30, 41, 59, 0.72); border: 2px solid rgba(255, 255, 255, 0.5); color: white; font-size: 22px; border-radius: 14px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.4); }
    .pad-btn:active, .pad-btn.active { background: rgba(59, 130, 246, 0.92); transform: scale(0.94); }
    .action-group { display: flex; gap: 14px; align-items: center; pointer-events: auto; touch-action: none; }
    .action-btn { width: 74px; height: 74px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.65); color: white; font-size: 15px; font-weight: bold; line-height: 1.2; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.45); }
    .btn-confirm { background: rgba(16, 185, 129, 0.82); }
    .btn-confirm:active { background: rgba(5, 150, 105, 0.95); transform: scale(0.92); }
    .btn-cancel { width: 64px; height: 64px; background: rgba(239, 68, 68, 0.82); }
    .btn-cancel:active { background: rgba(220, 38, 38, 0.95); transform: scale(0.92); }
  `;
  document.head.appendChild(style);

  // 2. 建立手把 HTML 結構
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
    <div class="action-group">
      <button class="action-btn btn-cancel" id="btn-cancel">取消<br>(Esc)</button>
      <button class="action-btn btn-confirm" id="btn-interact">確認<br>/進港</button>
    </div>
  `;
  document.body.appendChild(pad);

  // 3. 綁定鍵盤模擬訊號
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
