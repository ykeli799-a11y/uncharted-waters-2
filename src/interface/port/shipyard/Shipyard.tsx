import { ReactNode, useState } from 'react';

import BuildingMenu from '../../common/BuildingMenu';
import {
  buyUsedShip,
  getAvailableSailorId,
  SELL_SHIP_MODIFIER,
  sellShipNumber,
} from '../../../state/actionsPort';
import ShipyardShipBox from './ShipyardShipBox';
import { shipData } from '../../../data/shipData';
import {
  getPlayerFleet,
  getPlayerFleetShip,
} from '../../../state/selectorsFleet';
import BuildingWrapper from '../BuildingWrapper';
import useBuilding from '../hooks/useBuilding';
import { VendorMessageBoxType } from '../../quest/getMessageBoxes';
import ShipyardShipInputName from './ShipyardShipInputName';
import { canAfford, getUsedShips } from '../../../state/selectors';
import { t } from '../../../i18n/zhHant';

const shipyardOptions = [
  'New Ship',
  'Used Ship',
  'Repair',
  'Sell',
  'Remodel',
  'Invest',
] as const;
type ShipyardOptions = (typeof shipyardOptions)[number];

const shipyardDisabledOptions: ShipyardOptions[] = [
  'New Ship',
  'Remodel',
  'Invest',
];

export default function Shipyard() {
  const { selectOption, back, next, state } = useBuilding<ShipyardOptions>();

  const [usedShipId, setUsedShipId] = useState<string>();

  const [selectedShipNumberToSell, setSelectedShipNumberToSell] =
    useState<number>();

  const { option, step } = state;

  let vendorMessage: VendorMessageBoxType = {
    body: '歡迎光臨造船廠，請問有什麼需要？',
  };

  const menu = (
    <BuildingMenu
      options={shipyardOptions.map((s) => ({
        label: t(s),
        value: s,
        disabled: shipyardDisabledOptions.includes(s),
      }))}
      onSelect={(s) => selectOption(s)}
      onCancel={back}
      hidden={option !== null}
    />
  );

  let menu2: ReactNode;

  let children: ReactNode;

  if (option === 'Used Ship') {
    const usedShips = getUsedShips();

    menu2 = (
      <BuildingMenu
        title="船型"
        options={Object.entries(usedShips).map(([id, shipId]) => ({
          label: t(shipData[shipId].name),
          value: id,
        }))}
        onSelect={(shipId) => {
          setUsedShipId(shipId);
          next();
        }}
        onCancel={back}
        level2
        hidden={step !== 0}
      />
    );

    if (usedShipId) {
      children = <ShipyardShipBox shipId={usedShips[usedShipId]} />;

      if (step === 1) {
        vendorMessage = {
          body: t(shipData[usedShips[usedShipId]].description),
          acknowledge: next,
        };
      }

      if (step === 2) {
        vendorMessage = {
          body: `這艘船售價 ${shipData[usedShips[usedShipId]].basePrice} 枚金幣，您意下如何？`,
          confirm: {
            yes: next,
            no: () => {
              setUsedShipId(undefined);
              back(2);
            },
          },
        };
      }

      if (step === 3) {
        if (!canAfford(shipData[usedShips[usedShipId]].basePrice)) {
          vendorMessage = {
            body: '很抱歉，您的金幣不足。',
            acknowledge: () => {
              setUsedShipId(undefined);
              back(3);
            },
          };
        } else if (!getAvailableSailorId()) {
          // the original game offers you to swap ship
          vendorMessage = {
            body: '目前沒有可擔任這艘船船長的水手。',
            acknowledge: () => {
              setUsedShipId(undefined);
              back(3);
            },
          };
        } else {
          vendorMessage = {
            body: '好吧，這艘船就是你的了。替它取個名字吧。',
          };

          children = (
            <ShipyardShipInputName
              onSubmit={(usedShipName) => {
                buyUsedShip(usedShipId, usedShipName);
                setUsedShipId(undefined);
                back(3);
              }}
              onCancel={() => {
                setUsedShipId(undefined);
                back(3);
              }}
            />
          );
        }
      }
    }
  }

  if (option === 'Repair') {
    vendorMessage = {
      body: '夥計，你的船隊目前狀況良好，不需要修理！',
      acknowledge: back,
    };
  }

  if (option === 'Sell') {
    if (getPlayerFleet().length === 1) {
      if (step === 0) {
        vendorMessage = {
          body: '目前只剩下旗艦，不能出售。',
          acknowledge: back,
        };
      }
    } else {
      menu2 = (
        <BuildingMenu
          title="我的船隻"
          options={getPlayerFleet().map((ship, i) => ({
            label: t(ship.name),
            value: i,
          }))}
          onSelect={(value) => {
            setSelectedShipNumberToSell(value);
            next();
          }}
          onCancel={back}
          level2
          hidden={step !== 0}
        />
      );

      if (step === 0) {
        vendorMessage = {
          body: '你想出售哪一艘船？',
        };
      }

      if (step === 1 && selectedShipNumberToSell !== undefined) {
        /*
          TODO
            As you currently cannot modify ships and there are no hull types,
            we can just use the defaults for the ship model in question.
         */
        const ship = getPlayerFleetShip(selectedShipNumberToSell);

        vendorMessage = {
          body: `這艘船我願意出價 ${shipData[ship.id].basePrice * SELL_SHIP_MODIFIER} 枚金幣收購，可以嗎？`,
          confirm: {
            yes: () => {
              sellShipNumber(selectedShipNumberToSell);
              setSelectedShipNumberToSell(undefined);
              back();
            },
            no: () => {
              setSelectedShipNumberToSell(undefined);
              back();
            },
          },
        };

        children = (
          <ShipyardShipBox shipId={ship.id} customShipName={ship.name} />
        );
      }
    }
  }

  return (
    <BuildingWrapper
      buildingId="3"
      vendorMessageBox={vendorMessage}
      menu={menu}
      menu2={menu2}
    >
      {children}
    </BuildingWrapper>
  );
}
