import { useState } from 'react';
import BuildingWrapper from './BuildingWrapper';
import MessageBox from '../common/MessageBox';
import state from '../../state/state';
import {
  buyTradeGood,
  dispatchTradeShip,
  exitBuilding,
} from '../../state/actionsPort';
import { getAvailableSpace, getPlayerFleet } from '../../state/selectorsFleet';
import { getTradePrice, tradeGoods, TradeGoodId } from '../../data/tradeGoods';
import { regularPorts } from '../../data/portData';
import { getPortData } from '../../game/port/portUtils';
import { t } from '../../i18n/zhHant';

const buttonClass =
  'px-4 py-2 m-1 border-2 border-[#6b4b2b] bg-[#ead7a5] text-black text-xl disabled:opacity-40';

export default function TradeMarket() {
  const [, setRefresh] = useState(0);
  const [shipNumber, setShipNumber] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [destinationPortId, setDestinationPortId] = useState('2');
  const [tab, setTab] = useState<'buy' | 'dispatch' | 'reports'>('buy');
  const fleet = getPlayerFleet();
  const currentPortId = state.portId || state.tradeBasePortId || '1';
  const currentPort = getPortData(currentPortId);
  const basePortId = state.tradeBasePortId || currentPortId;
  const atBase = currentPortId === basePortId;
  const destinationPort = getPortData(destinationPortId);
  const selectedShip = fleet[shipNumber];
  const activeVoyage = state.tradeVoyages.find(
    (voyage) => voyage.shipNumber === shipNumber,
  );

  const refresh = () => setRefresh((value) => value + 1);

  const buy = (goodId: TradeGoodId) => {
    if (buyTradeGood(shipNumber, goodId, quantity)) refresh();
  };

  const dispatch = () => {
    if (dispatchTradeShip(shipNumber, destinationPortId)) {
      setTab('dispatch');
      refresh();
    }
  };

  return (
    <BuildingWrapper
      buildingId="1"
      vendorMessageBox={{
        body: '歡迎來到貿易市場。先購買貨物裝船，再派遣船隻前往其他港口自動出售並返航。',
      }}
    >
      <div className="absolute left-[16px] top-[240px] w-[1240px]">
        <MessageBox>
          <div className="p-4 text-xl text-black">
            <div className="flex flex-wrap items-center justify-between border-b-2 border-[#8a7048] pb-3 mb-3">
              <div className="text-2xl font-bold">船隊貿易中心</div>
              <button
                type="button"
                className={buttonClass}
                onClick={() => exitBuilding()}
              >
                離開市場
              </button>
              <div>現金：{state.gold.toLocaleString()} 金幣</div>
              <div>根據地：{t(getPortData(basePortId).name)}</div>
              <div>目前港口：{t(currentPort.name)}</div>
            </div>
            <div className="flex gap-2 mb-3">
              <button className={buttonClass} onClick={() => setTab('buy')}>採購商品</button>
              <button className={buttonClass} onClick={() => setTab('dispatch')}>派遣船隊</button>
              <button className={buttonClass} onClick={() => setTab('reports')}>航行報告（{state.tradeReports.length}）</button>
            </div>
            {fleet.length === 0 ? (
              <div>目前沒有船隻。請先取得船隻，才能開始貿易。</div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <label>
                    船隻：
                    <select
                      className="ml-2 p-2 border border-black"
                      value={shipNumber}
                      onChange={(event) => setShipNumber(Number(event.target.value))}
                    >
                      {fleet.map((ship, index) => (
                        <option value={index} key={ship.id + ship.name}>
                          {ship.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {selectedShip && (
                    <span>船艙剩餘：{getAvailableSpace(shipNumber)} 單位</span>
                  )}
                  {activeVoyage && (
                    <span className="text-red-700">
                      {activeVoyage.status === 'outbound' ? '前往目的港' : '返回根據地'}：
                      {Math.floor(activeVoyage.elapsedDays)}/{activeVoyage.travelDays} 天
                    </span>
                  )}
                </div>
                {tab === 'buy' && selectedShip && (
                  <>
                    {!atBase && (
                      <div className="text-red-700 mb-2">必須回到根據地才能採購及派遣船隻。</div>
                    )}
                    <div className="mb-3">
                      購買數量：
                      <button className={buttonClass} onClick={() => setQuantity(Math.max(1, quantity - 1))}>－</button>
                      <strong className="inline-block min-w-12 text-center">{quantity}</strong>
                      <button className={buttonClass} onClick={() => setQuantity(Math.min(999, quantity + 1))}>＋</button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.values(tradeGoods).map((good) => {
                        const price = currentPort.isSupplyPort
                          ? good.basePrice
                          : getTradePrice(good.id, currentPort.marketId, currentPort.economy, false);
                        return (
                          <div key={good.id} className="flex items-center justify-between border border-[#9a825b] p-2">
                            <span>{good.name}　{price.toLocaleString()}／單位</span>
                            <button
                              className={buttonClass}
                              disabled={!atBase || !!activeVoyage || quantity > getAvailableSpace(shipNumber) || price * quantity > state.gold}
                              onClick={() => buy(good.id)}
                            >
                              裝船購買
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-3 border-t border-[#8a7048] pt-2">
                      <strong>目前船貨：</strong>
                      {selectedShip.cargo.filter((item) => item.type in tradeGoods).length === 0
                        ? '尚無貿易貨物'
                        : selectedShip.cargo.filter((item) => item.type in tradeGoods).map((item) => (
                            <span className="mr-4" key={item.type}>
                              {tradeGoods[item.type as TradeGoodId].name} × {item.quantity}
                            </span>
                          ))}
                    </div>
                  </>
                )}
                {tab === 'dispatch' && selectedShip && (
                  <div className="space-y-3">
                    <div>選擇目的港，船隻將依照船速與海況實際航行，抵達後出售全部貿易貨物，再自動返航。</div>
                    <label className="block">
                      目的港：
                      <select
                        className="ml-2 p-2 border border-black"
                        value={destinationPortId}
                        onChange={(event) => setDestinationPortId(event.target.value)}
                      >
                        {regularPorts.map((port, index) => (
                          <option value={String(index + 1)} key={t(port.name)}>
                            {t(port.name)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="border-2 border-[#9a825b] bg-[#f5e9c8] p-3">
                      <div className="font-bold mb-2">
                        {t(currentPort.name)} → {t(destinationPort.name)}：商品物價比較
                      </div>
                      <div className="text-sm mb-2">
                        以下為每單位金幣價格；更換目的港即可查看該港行情。售價為船隊抵達時的預估收購價。
                      </div>
                      <div className="grid grid-cols-5 gap-1 border-b border-[#9a825b] pb-1 font-bold text-base">
                        <span>商品</span>
                        <span>出發港採購</span>
                        <span>目的港採購</span>
                        <span>目的港收購</span>
                        <span>預估價差</span>
                      </div>
                      {Object.values(tradeGoods).map((good) => {
                        const originBuy = getTradePrice(
                          good.id,
                          currentPort.marketId,
                          currentPort.economy,
                          false,
                        );
                        const destinationBuy = getTradePrice(
                          good.id,
                          destinationPort.marketId,
                          destinationPort.economy,
                          false,
                        );
                        const destinationSell = getTradePrice(
                          good.id,
                          destinationPort.marketId,
                          destinationPort.economy,
                          true,
                        );
                        const margin = destinationSell - originBuy;
                        return (
                          <div key={good.id} className="grid grid-cols-5 gap-1 border-b border-[#c5b18a] py-1 text-base">
                            <span>{good.name}</span>
                            <span>{originBuy.toLocaleString()}</span>
                            <span>{destinationBuy.toLocaleString()}</span>
                            <span>{destinationSell.toLocaleString()}</span>
                            <strong className={margin >= 0 ? 'text-green-800' : 'text-red-700'}>
                              {margin > 0 ? '+' : ''}{margin.toLocaleString()}
                            </strong>
                          </div>
                        );
                      })}
                      {destinationPort.isSupplyPort && (
                        <div className="text-red-700 mt-2">此港口目前不開放船隊貿易。</div>
                      )}
                    </div>
                    <button
                      className={buttonClass}
                      disabled={!atBase || !!activeVoyage || !selectedShip.cargo.some((item) => item.type in tradeGoods) || destinationPortId === basePortId || destinationPort.isSupplyPort}
                      onClick={dispatch}
                    >
                      派遣自動貿易
                    </button>
                    {!atBase && <div className="text-red-700">主角目前不在根據地，無法派遣。</div>}
                    {activeVoyage && <div>船隻正在執行航線，請等待返航。</div>}
                  </div>
                )}
                {tab === 'reports' && (
                  <div className="max-h-[340px] overflow-auto">
                    {state.tradeVoyages.map((voyage) => {
                      const destination = getPortData(voyage.destinationPortId);
                      const ship = fleet[voyage.shipNumber];
                      return (
                        <div className="border-b border-[#9a825b] py-2" key={voyage.shipNumber}>
                          {ship?.name || '船隻'}：{voyage.status === 'outbound' ? '航向' : '返航'} {t(destination.name)}，
                          {voyage.elapsedDays}/{voyage.travelDays} 天；目前收入 {voyage.revenue.toLocaleString()}
                        </div>
                      );
                    })}
                    {state.tradeReports.map((report, index) => (
                      <div className="border-b border-[#9a825b] py-2" key={report.completedAt + report.shipName + index}>
                        {report.shipName} 往返 {t(report.destinationName)}：成本 {report.purchaseCost.toLocaleString()}，
                        銷售收入 {report.revenue.toLocaleString()}，
                        <strong className={report.profit >= 0 ? 'text-green-800' : 'text-red-700'}>
                          {report.profit >= 0 ? '利潤' : '虧損'} {Math.abs(report.profit).toLocaleString()}
                        </strong>
                      </div>
                    ))}
                    {!state.tradeVoyages.length && !state.tradeReports.length && <div>目前沒有航行紀錄。</div>}
                  </div>
                )}
              </>
            )}
          </div>
        </MessageBox>
      </div>
    </BuildingWrapper>
  );
}
