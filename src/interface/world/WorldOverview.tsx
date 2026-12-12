import { useEffect, useRef } from 'react';

import Assets from '../../assets';
import { WORLD_MAP_COLUMNS } from '../../constants';
import { regularPorts, supplyPorts } from '../../data/portData';
import state from '../../state/state';
import { getStartFrame } from '../../game/world/worldCharacters';
import { getPortData } from '../../game/port/portUtils';
import { t } from '../../i18n/zhHant';

interface Props {
  onClose: () => void;
}

const WORLD_MAP_ROWS = 1080;
const TILE_SIZE = 32;

export default function WorldOverview({ onClose }: Props) {
  const mapCanvasRef = useRef<HTMLCanvasElement>(null);
  const markerCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const mapCanvas = mapCanvasRef.current;
    const markerCanvas = markerCanvasRef.current;
    if (!mapCanvas || !markerCanvas) return undefined;

    mapCanvas.width = WORLD_MAP_COLUMNS;
    mapCanvas.height = WORLD_MAP_ROWS;
    markerCanvas.width = WORLD_MAP_COLUMNS;
    markerCanvas.height = WORLD_MAP_ROWS;

    const mapContext = mapCanvas.getContext('2d');
    const markerContext = markerCanvas.getContext('2d');
    if (!mapContext || !markerContext) return undefined;

    // Build a one-pixel-per-original-tile overview from the game's own
    // worldTilemap and worldTileset. No replacement geography is introduced.
    const tilemap = Assets.data('worldTilemap');
    const tileset = Assets.images('worldTileset');
    const tilesetContext = tileset.getContext('2d');
    if (!tilesetContext) return undefined;

    const tilesetPixels = tilesetContext.getImageData(
      0,
      0,
      tileset.width,
      tileset.height,
    ).data;
    const overview = mapContext.createImageData(
      WORLD_MAP_COLUMNS,
      WORLD_MAP_ROWS,
    );
    const overviewPixels = overview.data;
    const fallbackPixel = 16 * tileset.width * 4 + 16 * 4;

    for (let index = 0; index < tilemap.length; index += 1) {
      const tile = tilemap[index];
      const sourceX = tile * TILE_SIZE + TILE_SIZE / 2;
      const sourceY = TILE_SIZE / 2;
      const sourcePixel =
        sourceX < tileset.width
          ? (sourceY * tileset.width + sourceX) * 4
          : fallbackPixel;
      const targetPixel = index * 4;
      overviewPixels[targetPixel] = tilesetPixels[sourcePixel];
      overviewPixels[targetPixel + 1] = tilesetPixels[sourcePixel + 1];
      overviewPixels[targetPixel + 2] = tilesetPixels[sourcePixel + 2];
      overviewPixels[targetPixel + 3] = 255;
    }

    mapContext.putImageData(overview, 0, 0);

    const shipSprites = Assets.images('worldShips');

    const drawMarkers = () => {
      markerContext.clearRect(
        0,
        0,
        WORLD_MAP_COLUMNS,
        WORLD_MAP_ROWS,
      );

      // Original port coordinates are used for every city marker.
      regularPorts.forEach((port, index) => {
        const isHomePort = index === 0;
        markerContext.beginPath();
        markerContext.fillStyle = isHomePort ? '#ffe08a' : '#f5f0d0';
        markerContext.strokeStyle = '#34271d';
        markerContext.lineWidth = isHomePort ? 3 : 2;
        markerContext.arc(
          port.position.x,
          port.position.y,
          isHomePort ? 9 : 5,
          0,
          Math.PI * 2,
        );
        markerContext.fill();
        markerContext.stroke();
      });

      // Supply ports also come from the original port data.
      supplyPorts.forEach((port) => {
        markerContext.beginPath();
        markerContext.fillStyle = '#9bd6e8';
        markerContext.strokeStyle = '#183b4a';
        markerContext.lineWidth = 2;
        markerContext.arc(
          port.position.x,
          port.position.y,
          4,
          0,
          Math.PI * 2,
        );
        markerContext.fill();
        markerContext.stroke();
      });

      state.tradeVoyages.forEach((voyage, index) => {
        const ship = state.fleets['1'].ships[voyage.shipNumber];
        if (!ship) return;

        const destination = getPortData(voyage.destinationPortId);
        const position = voyage.position || getPortData(voyage.originPortId).position;

        markerContext.beginPath();
        markerContext.strokeStyle = index === 0 ? '#ffe08a' : '#7ddcff';
        markerContext.lineWidth = 4;
        markerContext.arc(
          destination.position.x,
          destination.position.y,
          12,
          0,
          Math.PI * 2,
        );
        markerContext.stroke();

        const frame = getStartFrame(ship, true);
        markerContext.drawImage(
          shipSprites,
          frame * 64,
          0,
          64,
          64,
          position.x - 12,
          position.y - 12,
          24,
          24,
        );

        markerContext.font = 'bold 18px sans-serif';
        const label =
          voyage.status === 'returning'
            ? `${ship.name} 返航`
            : voyage.status === 'atDestination'
              ? `${ship.name} 等待裝貨`
              : `${ship.name} 前往 ${t(destination.name)}`;
        const labelX = Math.min(
          Math.max(position.x + 16, 4),
          WORLD_MAP_COLUMNS - 220,
        );
        const labelY = Math.max(position.y - 18, 22);
        const labelWidth = markerContext.measureText(label).width + 14;
        markerContext.fillStyle = 'rgba(35, 27, 17, 0.9)';
        markerContext.fillRect(labelX, labelY - 19, labelWidth, 25);
        markerContext.strokeStyle = index === 0 ? '#ffe08a' : '#7ddcff';
        markerContext.lineWidth = 2;
        markerContext.strokeRect(labelX, labelY - 19, labelWidth, 25);
        markerContext.fillStyle = '#fff2c2';
        markerContext.fillText(label, labelX + 7, labelY);
      });
    };

    drawMarkers();
    const interval = window.setInterval(drawMarkers, 500);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-3 z-40 flex flex-col border-4 border-[#6b4b2b] bg-[#ead7a5] p-3 text-[#34271d] shadow-2xl">
      <div className="mb-2 flex shrink-0 items-center justify-between gap-3">
        <div>
          <div className="text-xl font-bold">世界地圖</div>
          <div className="text-xs">沿用原版地圖資料、港口座標與船隻圖像</div>
        </div>
        <button
          type="button"
          className="border-2 border-[#6b4b2b] bg-[#f4e8c5] px-4 py-2 font-bold"
          onClick={onClose}
        >
          關閉
        </button>
      </div>
      <div className="relative mx-auto w-full overflow-hidden border-2 border-[#6b4b2b] bg-[#9bb8b2]">
        <canvas
          ref={mapCanvasRef}
          className="block h-auto w-full"
          aria-label="原版世界地圖"
        />
        <canvas
          ref={markerCanvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        />
      </div>
      <div className="mt-2 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold">
        <span>金色：里斯本根據地</span>
        <span>白色：一般港口</span>
        <span>藍色：補給港</span>
        <span>船隻圖示：目前航行位置</span>
      </div>
      {state.tradeVoyages.length > 0 && (
        <div className="mt-2 max-h-24 shrink-0 overflow-y-auto border-t border-[#9a8056] pt-2 text-xs">
          {state.tradeVoyages.map((voyage) => {
            const ship = state.fleets['1'].ships[voyage.shipNumber];
            if (!ship) return null;
            const destination = getPortData(voyage.destinationPortId);
            const status =
              voyage.status === 'returning'
                ? '返航中'
                : voyage.status === 'atDestination'
                  ? '目的港等待裝貨'
                  : '去程航行中';
            return (
              <div key={voyage.shipNumber}>
                {ship.name}｜{status}｜目的港：{t(destination.name)}｜進度：
                {Math.floor((voyage.elapsedDays || 0) * 100)}%
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
