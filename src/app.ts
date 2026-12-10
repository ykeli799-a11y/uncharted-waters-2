import Assets from './assets';
import { SAVED_STATE_KEY } from './constants';
import Input from './input';
import renderInterface from './interface/Interface';
import createWorld from './game/world/world';
import createPort from './game/port/port';

import state, { saveState } from './state/state';
import { updateGeneral } from './state/actionsPort';
import { setDockedFleetPositions, worldTimeTick } from './state/actionsWorld';

type VoyageWorld = ReturnType<typeof createWorld>;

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

  const voyageWorlds = new Map<number, VoyageWorld>();

  // Trade ships must keep sailing while the protagonist stays in the harbor.
  // Run simulation ticks independently from canvas creation, port animation,
  // and React building screens so opening a building never starts the clock.
  window.setInterval(() => {
    if (state.portId !== null && state.tradeVoyages.length > 0) {
      worldTimeTick();
    }
  }, 67);

  const loop = () => {
    if (state.portId !== null) {
      if (!state.port) {
        state.port = createPort(state.portId);
      }

      if (state.buildingId === null) {
        state.port.update();
        state.port.draw();
      }

      // Each dispatched ship gets its own canvas, camera and world renderer.
      // Advance the shared simulation clock exactly once per frame, regardless
      // of how many ships are currently sailing.
      const activeShipNumbers = state.tradeVoyages.map((voyage) => voyage.shipNumber);
      activeShipNumbers.forEach((shipNumber) => {
        const canvasId = `voyage-camera-${shipNumber}`;
        const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
        if (!canvas) return; // React mounts newly-created voyage panels on its next render.
        let voyageWorld = voyageWorlds.get(shipNumber);
        if (!voyageWorld) {
          voyageWorld = createWorld(canvasId, shipNumber);
          voyageWorlds.set(shipNumber, voyageWorld);
        }
      });
      for (const shipNumber of voyageWorlds.keys()) {
        if (!activeShipNumbers.includes(shipNumber)) voyageWorlds.delete(shipNumber);
      }
      voyageWorlds.forEach((voyageWorld) => voyageWorld.draw());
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
