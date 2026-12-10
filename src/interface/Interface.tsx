import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import Right from './Right';
import Left from './Left';
import PortInfo from './port/PortInfo';
import Provisions from './world/Provisions';
import Indicators from './world/Indicators';
import Camera from './Camera';
import updateInterface from '../state/updateInterface';
import Building from './port/Building';
import { classNames } from './interfaceUtils';
import useFade from './port/hooks/useFade';
import state from '../state/state';

import './global.css';

type Props = {
  /*
    The state of Interface is updated outside of React. This is made possible
    by assigning setStates to an outside object. Calls to that object’s methods
    are delayed until Interface has mounted.

    Using a shared Redux Store could be a solution, but changes don’t happen
    fast enough.
   */
  resolve: () => void;
};

function Interface({ resolve }: Props) {
  const [portId, setPortId] = useState<string | null>(null);
  const [buildingId, setBuildingId] = useState<string | null>(null);
  const [timePassed, setTimePassed] = useState(0);
  const [gold, setGold] = useState(0);
  const [showVoyageInset, setShowVoyageInset] = useState(
    state.tradeVoyages.length > 0,
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setShowVoyageInset(state.tradeVoyages.length > 0);
    }, 500);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    resolve();
  }, []);

  updateInterface.general = (general) => {
    setPortId(general.portId);
    setBuildingId(general.buildingId);
    setTimePassed(general.timePassed);
    setGold(general.gold);
  };

  const { fade, onAnimationEnd } = useFade();

  const inPort = portId !== null;

  return (
    <div className="[image-rendering:pixelated]">
      <div className="flex items-stretch">
        <Left
          portId={portId}
          buildingId={buildingId}
          timePassed={timePassed}
          gold={gold}
        >
          <Provisions hidden={inPort} />
        </Left>
        <div
          className={classNames(
            'w-[1280px] h-[800px] relative select-none',
            fade ? 'fade-out' : '',
          )}
          onAnimationEnd={onAnimationEnd}
          onContextMenu={(e) => e.preventDefault()}
        >
          {buildingId !== null && <Building buildingId={buildingId} />}
          <div className={buildingId ? 'hidden' : ''}>
            <Camera />
          </div>
          <div
            className={classNames(
              'absolute right-4 bottom-4 z-20 w-[340px] border-4 border-[#6b4b2b] bg-[#ead7a5] p-2 shadow-xl',
              showVoyageInset ? '' : 'hidden',
            )}
          >
            <div className="mb-1 flex items-center justify-between text-sm font-bold text-[#34271d]">
              <span>船隊航行監視</span>
              <span>即時航線</span>
            </div>
            <canvas
              id="voyage-camera"
              width="320"
              height="200"
              className="block h-[200px] w-full border-2 border-[#6b4b2b] [image-rendering:pixelated]"
            />
          </div>
        </div>
        <Right>
          {inPort && <PortInfo portId={portId} />}
          <Indicators hidden={inPort} />
        </Right>
      </div>
    </div>
  );
}

const renderInterface = () =>
  new Promise<void>((resolve) => {
    const container = document.getElementById('game');
    const root = createRoot(container!);
    root.render(
      <React.StrictMode>
        <Interface resolve={resolve} />
      </React.StrictMode>,
    );
  });

export default renderInterface;
