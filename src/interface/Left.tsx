import { ReactNode, useState } from 'react';

import {
  classNames,
  getCoins,
  getDate,
  getHoursMinutes,
  getIngots,
  hudClass,
} from './interfaceUtils';
import updateInterface from '../state/updateInterface';
import Sound from './sound/Sound';
import Fleet from './Fleet';
import Popover from './common/Popover';
import Items from './Items';
import Mates from './Mates';
import { t } from '../i18n/zhHant';
import { SAVED_STATE_KEY } from '../constants';

interface Props {
  portId: string | null;
  buildingId: string | null;
  timePassed: number;
  gold: number;
  children?: ReactNode;
}

export default function Left({
  portId,
  buildingId,
  timePassed,
  gold,
  children = null,
}: Props) {
  const [dayAtSea, setDayAtSea] = useState(0);

  updateInterface.dayAtSea = (d) => {
    setDayAtSea(d);
  };

  const inPort = portId !== null;

  return (
    <div
      className={classNames(hudClass, 'flex flex-col justify-between')}
      data-test="left"
    >
      <div className="p-5">
        <div className="text-2xl font-bold whitespace-nowrap">
          {getDate(timePassed)}
        </div>
        <div className="mb-20">
          {inPort ? getHoursMinutes(timePassed) : `第 ${dayAtSea} 天`}
        </div>
        <div className="text-sm">{t('Ingots')}</div>
        <div className="mb-4 text-right text-xl">{getIngots(gold)}</div>
        <div className="text-sm">{t('Coins')}</div>
        <div className="mb-4 text-right text-xl">{getCoins(gold)}</div>
        {Boolean(children) && <div>{children}</div>}
      </div>
      {inPort && (
        <div className="select-none">
          <Popover label={t('Mates')}>
            <Mates />
          </Popover>
          <Popover label={t('Fleet')}>
            <Fleet />
          </Popover>
          <Popover label={t('Items')}>
            <Items />
          </Popover>
        </div>
      )}
      <div className="p-5 text-right space-y-3">
        <button
          type="button"
          className="w-full border-2 border-[#6b4b2b] bg-[#ead7a5] px-3 py-2 text-sm font-bold text-[#34271d] shadow hover:bg-[#d9bd80] active:translate-y-px"
          onClick={() => {
            const confirmed = window.confirm(
              '確定要重新開始遊戲嗎？目前進度、船隊與貿易紀錄都會清除。',
            );
            if (!confirmed) return;
            window.localStorage.removeItem(SAVED_STATE_KEY);
            window.location.reload();
          }}
        >
          重新開始
        </button>
        <Sound portId={portId} buildingId={buildingId} />
      </div>
    </div>
  );
}
