(function () {
  // 1. 建立手把外觀樣式
  const style = document.createElement('style');
  style.textContent = `
    #mobile-gamepad {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 99999;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding: 16px;
      box-sizing: border-box;
      pointer-events: none;
      user-select: none;
      -webkit-user-select: none;
      transform-origin: top left;
    }
    .dpad-grid { display: grid; grid-template-columns: repeat(3, 52px); grid-template-rows: repeat(3, 52px); gap: 5px; pointer-events: auto; touch-action: none; }
    .pad-btn { background: rgba(30, 41, 59, 0.78); border: 2px solid rgba(255, 255, 255, 0.55); color: white; font-size: 20px; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.5); }
    .pad-btn:active, .pad-btn.active { background: rgba(59, 130, 246, 0.95); transform: scale(0.94); }
    .action-group { display: flex; gap: 12px; align-items: center; pointer-events: auto; touch-action: none; }
    .action-btn { width: 68px; height: 68px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.7); color: white; font-size: 14px; font-weight: bold; line-height: 1.2; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5); }
    .btn-confirm { background: rgba(16, 185, 129, 0.85); }
    .btn-confirm:active { background: rgba(5, 150, 105, 0.98); transform: scale(0.92); }
    .btn-cancel { width: 58px; height: 58px; background: rgba(239, 68, 68, 0.85); }
    .btn-cancel:active { background: rgba(220, 38, 38, 0.98); transform: scale(0.92); }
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

  // 3. 動態鎖定手機實際可見螢幕（解決 1640px 寬網頁縮放跑位問題）
  const syncViewport = () => {
    if (window.visualViewport) {
      const vv = window.visualViewport;
      pad.style.width = vv.width + 'px';
      pad.style.height = vv.height + 'px';
      pad.style.transform = `translate(${vv.offsetLeft}px, ${vv.offsetTop}px)`;
    } else {
      pad.style.width = window.innerWidth + 'px';
      pad.style.height = window.innerHeight + 'px';
    }
  };
  syncViewport();
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewport);
    window.visualViewport.addEventListener('scroll', syncViewport);
  }
  window.addEventListener('resize', syncViewport);
  window.addEventListener('scroll', syncViewport);

  // 4. 綁定鍵盤模擬訊號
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
