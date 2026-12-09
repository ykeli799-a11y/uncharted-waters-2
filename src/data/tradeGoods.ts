export type TradeGoodId =
  | 'grain'
  | 'wine'
  | 'salt'
  | 'cloth'
  | 'silk'
  | 'spices'
  | 'porcelain'
  | 'tea';

export interface TradeGood {
  id: TradeGoodId;
  name: string;
  basePrice: number;
  marketFactors: Record<string, number>;
}

export const tradeGoods: Record<TradeGoodId, TradeGood> = {
  grain: { id: 'grain', name: '穀物', basePrice: 30, marketFactors: { '1': 0.85, '2': 0.9, '3': 1, '4': 1.15, '5': 1.1, '6': 1.25, '7': 1.2, '8': 1.15, '9': 1.2, '10': 1.1, '11': 1.15, '12': 1.1, '13': 1.05 } },
  wine: { id: 'wine', name: '葡萄酒', basePrice: 75, marketFactors: { '1': 0.8, '2': 1.1, '3': 1, '4': 1.15, '5': 1.2, '6': 1.25, '7': 1.2, '8': 1.2, '9': 1.2, '10': 1.15, '11': 1.25, '12': 1.2, '13': 1.2 } },
  salt: { id: 'salt', name: '食鹽', basePrice: 45, marketFactors: { '1': 1, '2': 0.9, '3': 0.9, '4': 0.85, '5': 1, '6': 1.15, '7': 1.1, '8': 1.1, '9': 1.2, '10': 1.15, '11': 1.2, '12': 1.1, '13': 1.05 } },
  cloth: { id: 'cloth', name: '棉布', basePrice: 110, marketFactors: { '1': 0.9, '2': 1, '3': 1, '4': 1.15, '5': 1.1, '6': 1.2, '7': 1.15, '8': 1.1, '9': 1.15, '10': 1.1, '11': 1.05, '12': 1, '13': 1 } },
  silk: { id: 'silk', name: '絲綢', basePrice: 260, marketFactors: { '1': 1.25, '2': 1.3, '3': 1.2, '4': 1.25, '5': 1.15, '6': 1.2, '7': 1.2, '8': 1.15, '9': 1.1, '10': 1.05, '11': 0.9, '12': 0.85, '13': 0.75 } },
  spices: { id: 'spices', name: '香料', basePrice: 220, marketFactors: { '1': 1.25, '2': 1.35, '3': 1.2, '4': 1.15, '5': 1.1, '6': 1.15, '7': 1.2, '8': 1.15, '9': 1, '10': 0.95, '11': 0.9, '12': 0.8, '13': 0.85 } },
  porcelain: { id: 'porcelain', name: '瓷器', basePrice: 190, marketFactors: { '1': 1.25, '2': 1.3, '3': 1.2, '4': 1.25, '5': 1.15, '6': 1.2, '7': 1.2, '8': 1.15, '9': 1.1, '10': 1.05, '11': 0.95, '12': 0.9, '13': 0.8 } },
  tea: { id: 'tea', name: '茶葉', basePrice: 160, marketFactors: { '1': 1.3, '2': 1.35, '3': 1.25, '4': 1.3, '5': 1.2, '6': 1.25, '7': 1.2, '8': 1.2, '9': 1.15, '10': 1.1, '11': 1, '12': 0.9, '13': 0.8 } },
};

export const getTradePrice = (goodId: TradeGoodId, marketId: string, economy: number, selling: boolean): number => {
  const good = tradeGoods[goodId];
  const regionalFactor = good.marketFactors[marketId] ?? 1;
  const economyFactor = 1.15 - Math.min(1000, Math.max(0, economy)) / 5000;
  const directionFactor = selling ? 0.72 : 1;
  return Math.max(1, Math.round(good.basePrice * regionalFactor * economyFactor * directionFactor));
};
