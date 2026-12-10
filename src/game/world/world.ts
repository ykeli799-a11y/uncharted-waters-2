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
import { TILE_SIZE } from '../../constants';
import state from '../../state/state';
import type { TradeVoyage } from '../../state/state';
import { getPortData } from '../port/portUtils';
import { t } from '../../i18n/zhHant';
import { findSeaRoute, getSeaRouteHeading } from './seaRoute';
import { shipData } from '../../data/shipData';

const compassArrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];

const getTradeShipPosition = (voyage: TradeVoyage, route: ReturnType<typeof findSeaRoute>) =>
  voyage.position || route?.[0];

const createWorld = (canvasId = 'camera') => {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
  if (!canvas) throw Error(`World canvas not found: ${canvasId}`);
  const context = canvas.getContext('2d', { alpha: false })!;

  const width = canvas.width / TILE_SIZE;
  const height = canvas.height / TILE_SIZE;

  const map = createMap([Math.ceil(width + 1), Math.ceil(height + 1)]);
  let cachedRouteKey = '';
  let cachedSeaRoute: ReturnType<typeof findSeaRoute> = undefined;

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
      // Advance the same 67ms movement clock used by direct player sailing.
      // Without this update, the value stays at zero in port and the trade
      // ship would receive one full game tick on every animation frame.
      PercentNextMove.update();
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
      if (activeVoyage) {
        const routeKey = `${activeVoyage.originPortId}:${activeVoyage.destinationPortId}`;
        if (routeKey !== cachedRouteKey) {
          cachedRouteKey = routeKey;
          cachedSeaRoute = findSeaRoute(
            getPortData(activeVoyage.originPortId).position,
            getPortData(activeVoyage.destinationPortId).position,
            map.tilemapRows,
            map.collisionAt,
          );
        }
      } else {
        cachedRouteKey = '';
        cachedSeaRoute = undefined;
      }
      const tradePosition = activeVoyage
        ? getTradeShipPosition(activeVoyage, cachedSeaRoute)
        : undefined;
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

      if (activeVoyage && cachedSeaRoute) {
        context.save();
        context.beginPath();
        context.setLineDash([5, 4]);
        context.strokeStyle = 'rgba(255, 224, 138, 0.8)';
        context.lineWidth = 2;
        const route = activeVoyage.status === 'outbound'
          ? cachedSeaRoute
          : [...cachedSeaRoute].reverse();
        for (let index = 1; index < route.length; index += 1) {
          const from = route[index - 1];
          const to = route[index];
          const fromX = getFromToAccountingForWrapAround(camera.x, from.x);
          const toX = getFromToAccountingForWrapAround(camera.x, to.x);
          const fromY = from.y - camera.y;
          const toY = to.y - camera.y;
          const nearFrom =
            Math.abs(fromX) <= width + 2 && Math.abs(fromY) <= height + 2;
          const nearTo =
            Math.abs(toX) <= width + 2 && Math.abs(toY) <= height + 2;
          if (!nearFrom && !nearTo) continue;
          context.moveTo(fromX * TILE_SIZE, fromY * TILE_SIZE);
          context.lineTo(toX * TILE_SIZE, toY * TILE_SIZE);
        }
        context.stroke();
        context.restore();
      }

      if (activeVoyage && tradeShip && tradePosition) {
        const activeRoute = activeVoyage.status === 'outbound'
          ? cachedSeaRoute!
          : [...cachedSeaRoute!].reverse();
        const heading = getSeaRouteHeading(
          activeRoute,
          activeVoyage.distanceTravelled ?? 0,
        );
        const frameOffsets = [0, 2, 2, 2, 4, 6, 6, 6];
        const tradeCharacter = {
          position: () => tradePosition,
          frame: () => getStartFrame(tradeShip, true) + frameOffsets[heading],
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
        context.fillRect(screenX - 5, screenY - 38, 210, 45);
        context.strokeRect(screenX - 5, screenY - 38, 210, 45);
        context.fillStyle = '#fff2c2';
        context.font = 'bold 12px sans-serif';
        const destinationName = getPortData(
          activeVoyage.status === 'outbound'
            ? activeVoyage.destinationPortId
            : activeVoyage.originPortId || state.tradeBasePortId || '1',
        ).name;
        const translatedDestinationName = t(destinationName);
        const progress = Math.floor(
          (activeVoyage.elapsedDays || 0) * 100,
        );
        context.fillText(
          `${tradeShip.name} ${activeVoyage.status === 'outbound' ? '前往' : '返航'} ${translatedDestinationName} ${progress}%`,
          screenX,
          screenY - 22,
          200,
        );
        const shipDesign = shipData[tradeShip.id];
        const durabilityPercent = Math.round((tradeShip.durability / shipDesign.durability) * 100);
        context.font = '11px sans-serif';
        context.fillText(
          `航速 ${((activeVoyage.speedFactor ?? 1) * 100).toFixed(0)}% 風 ${compassArrows[activeVoyage.windDirection ?? 0]}${activeVoyage.windSpeed ?? 0} 洋流 ${compassArrows[activeVoyage.currentDirection ?? 0]}${activeVoyage.currentSpeed ?? 0} 船況 ${durabilityPercent}%`,
          screenX,
          screenY - 7,
          200,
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
