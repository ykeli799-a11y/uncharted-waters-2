import Assets from '../../assets';
import createMap from '../../map';
import PercentNextMove from '../../percentNextMove';
import createWorldCharacters, { getStartFrame } from './worldCharacters';
import { getTimeOfDay } from '../../state/selectors';
import { worldTimeTick } from '../../state/actionsWorld';
import {
  drawCamera,
  drawCharacter,
  getCameraPosition,
  getFromToAccountingForWrapAround,
} from './sharedUtils';
import { TILE_SIZE, WORLD_MAP_COLUMNS } from '../../constants';
import state from '../../state/state';
import type { TradeVoyage } from '../../state/state';
import { getPortData } from '../port/portUtils';
import { t } from '../../i18n/zhHant';

const getTradeShipPosition = (voyage: TradeVoyage) => {
  const origin = getPortData(voyage.originPortId || state.tradeBasePortId || '1').position;
  const destination = getPortData(voyage.destinationPortId).position;
  const progress = Math.max(0, Math.min(1, voyage.elapsedDays / voyage.travelDays));
  const from = voyage.status === 'outbound' ? origin : destination;
  const to = voyage.status === 'outbound' ? destination : origin;
  const deltaX = getFromToAccountingForWrapAround(from.x, to.x);

  return {
    x: ((from.x + deltaX * progress) % WORLD_MAP_COLUMNS + WORLD_MAP_COLUMNS) % WORLD_MAP_COLUMNS,
    y: from.y + (to.y - from.y) * progress,
  };
};

const createWorld = (canvasId = 'camera') => {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
  if (!canvas) throw Error(`World canvas not found: ${canvasId}`);
  const context = canvas.getContext('2d', { alpha: false })!;

  const width = canvas.width / TILE_SIZE;
  const height = canvas.height / TILE_SIZE;

  const map = createMap([Math.ceil(width + 1), Math.ceil(height + 1)]);

  const characters = createWorldCharacters(map);

  return {
    update: () => {
      PercentNextMove.update();

      if (PercentNextMove.get() !== 0) {
        return;
      }

      worldTimeTick();

      characters.update();
    },
    // The port scene owns the shared movement clock while the inset is open.
    updateVoyagesOnly: () => {
      if (PercentNextMove.get() === 0) {
        worldTimeTick();
      }
    },
    draw: () => {
      const player = characters.player();
      const activeVoyage = state.tradeVoyages[0];
      const tradeShip = activeVoyage
        ? state.fleets['1'].ships[activeVoyage.shipNumber]
        : undefined;
      const tradePosition = activeVoyage ? getTradeShipPosition(activeVoyage) : undefined;
      const cameraTarget = tradePosition
        ? { position: () => tradePosition, width: 2, height: 2 }
        : player;
      const camera = getCameraPosition(
        cameraTarget,
        { width, height },
        map,
        PercentNextMove.get(),
        true,
      );

      drawCamera(context, { ...camera, width, height }, map, getTimeOfDay());

      const npcs = characters.npcs();

      npcs.forEach((npc) => {
        drawCharacter(
          context,
          Assets.images('worldShips'),
          npc,
          camera,
          PercentNextMove.get(),
        );
      });

      if (activeVoyage && tradeShip && tradePosition) {
        const tradeCharacter = {
          position: () => tradePosition,
          frame: () => getStartFrame(tradeShip, true),
          width: 2,
          height: 2,
        };
        const screenX =
          getFromToAccountingForWrapAround(camera.x, tradePosition.x) * TILE_SIZE;
        const screenY = (tradePosition.y - camera.y) * TILE_SIZE;

        drawCharacter(
          context,
          Assets.images('worldShips'),
          tradeCharacter,
          camera,
          0,
        );

        context.save();
        context.strokeStyle = '#ffe08a';
        context.lineWidth = 3;
        context.fillStyle = 'rgba(35, 27, 17, 0.88)';
        context.fillRect(screenX - 5, screenY - 30, 190, 25);
        context.strokeRect(screenX - 5, screenY - 30, 190, 25);
        context.fillStyle = '#fff2c2';
        context.font = 'bold 14px sans-serif';
        const destinationName = getPortData(
          activeVoyage.status === 'outbound'
            ? activeVoyage.destinationPortId
            : activeVoyage.originPortId || state.tradeBasePortId || '1',
        ).name;
        const translatedDestinationName = t(destinationName);
        const progress = Math.floor(
          (activeVoyage.elapsedDays / activeVoyage.travelDays) * 100,
        );
        context.fillText(
          `${tradeShip.name} ${activeVoyage.status === 'outbound' ? '前往' : '返航'} ${translatedDestinationName} ${progress}%`,
          screenX,
          screenY - 12,
          180,
        );
        context.strokeStyle = '#ffe08a';
        context.lineWidth = 2;
        context.strokeRect(screenX - 4, screenY - 4, 72, 72);
        context.restore();
      }

      // player drawn last as there’s no collision at sea
      drawCharacter(
        context,
        Assets.images('worldShips'),
        player,
        camera,
        PercentNextMove.get(),
      );
    },
    characters: () => characters,
  };
};

export type World = ReturnType<typeof createWorld>;

export default createWorld;
