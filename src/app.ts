import Assets from './assets';
import { SAVED_STATE_KEY } from './constants';
import Input from './input';
import renderInterface from './interface/Interface';
import createWorld from './game/world/world';
import createPort from './game/port/port';

import state, { saveState } from './state/state';
import { updateGeneral } from './state/actionsPort';
import { setDockedFleetPositions } from './state/actionsWorld';

const start = async () => {
  // Complete a pending restart before any initialization or autosave can run.
  if (window.sessionStorage.getItem('restartGame') === '1') {
    window.localStorage.removeItem(SAVED_STATE_KEY);
    window.sessionStorage.removeItem('restartGame');
  }

  await Assets.load();
  Input.setup();

  await renderInterface();

  updateGeneral();

  setDockedFleetPositions();

  // Autosave every three seconds, and again when the page is backgrounded or closed.
  window.setInterval(saveState, 3000);
  window.addEventListener('pagehide', saveState);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveState();
  });
  window.addEventListener('game:save', () => {
    const saved = saveState();
    window.dispatchEvent(new CustomEvent('game:save-result', { detail: { saved } }));
  });

  const loop = () => {
    if (state.portId !== null) {
      if (!state.port) {
        state.port = createPort(state.portId);
      }

      if (state.buildingId === null) {
        state.port.update();
        state.port.draw();
      }

      // Keep trade simulation running while the protagonist remains at port.
      const voyageCanvas = document.getElementById('voyage-camera') as HTMLCanvasElement | null;\n      if (voyageCanvas) voyageCanvas.style.display = state.tradeVoyages.length ? 'block' : 'none';\n\n      if (state.tradeVoyages.length) {
        if (!state.world) {
          state.world = createWorld('voyage-camera');
        }
        state.world.updateVoyagesOnly();
        state.world.draw();
      }
    } else {
      if (!state.world) {
        state.world = createWorld();
      }

      state.world.update();
      state.world.draw();
    }

    requestAnimationFrame(loop);
  };

  requestAnimationFrame(loop);
};

void start();
