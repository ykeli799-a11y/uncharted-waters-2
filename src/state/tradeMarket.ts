import state from './state';
import { getTradePrice, tradeGoods, TradeGoodId } from '../data/tradeGoods';
import { getPortData } from '../game/port/portUtils';

export interface MarketQuote {
  price: number;
  stock: number;
  capacity: number;
  specialty: boolean;
  available: boolean;
}

const marketSpecialties: Record<string, TradeGoodId[]> = {
  '1': ['wine', 'cloth', 'oliveOil'],
  '2': ['amber', 'furs', 'grain'],
  '3': ['wine', 'salt', 'oliveOil', 'marble'],
  '4': ['salt', 'spices', 'dates'],
  '5': ['cloth', 'spices', 'dates', 'rosewater'],
  '6': ['salt', 'spices', 'ivory', 'ebony'],
  '7': ['grain', 'spices', 'cacao', 'tobacco', 'leather'],
  '8': ['grain', 'spices', 'cacao', 'silver', 'leather'],
  '9': ['spices', 'salt', 'ivory', 'ebony', 'incense'],
  '10': ['spices', 'cloth', 'dates', 'coffee', 'rosewater', 'incense'],
  '11': ['cloth', 'spices', 'pepper', 'indigo', 'dyes'],
  '12': ['spices', 'tea', 'pepper', 'cloves', 'nutmeg'],
  '13': ['silk', 'porcelain', 'tea'],
};
const portSpecialties: Record<string, TradeGoodId[]> = {
  '1': ['wine', 'salt'],
  '2': ['wine'],
  '3': ['cloth', 'spices'],
  '8': ['wine', 'salt'],
  '9': ['cloth'],
  '14': ['silk', 'spices'],
  '19': ['grain', 'cloth'],
  '30': ['cloth'],
  '34': ['cloth', 'grain'],
  '58': ['wine'],
  '84': ['tea', 'spices'],
  '87': ['spices'],
  '95': ['silk', 'porcelain'],
  '96': ['silk', 'porcelain', 'tea'],
  '100': ['porcelain', 'tea'],
};
const industrySpecialties: Record<string, TradeGoodId[]> = {
  '1': ['wine', 'cloth'], '2': ['grain', 'cloth'], '3': ['cloth', 'silk'],
  '4': ['wine', 'salt'], '5': ['wine', 'cloth'], '6': ['salt', 'spices'],
  '7': ['spices', 'tea'], '8': ['grain', 'spices'], '9': ['silk', 'porcelain'],
  '10': ['silk', 'porcelain'], '11': ['grain', 'spices'],
};

const hash = (value: string): number => {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
};

const getPortSpecialties = (portId: string): Set<TradeGoodId> => {
  const port = getPortData(portId);
  const marketId = port.isSupplyPort ? '1' : port.marketId;
  const industryId = port.isSupplyPort ? '1' : port.industryId;
  return new Set<TradeGoodId>([
    ...(marketSpecialties[marketId] || []),
    ...(industrySpecialties[industryId] || []),
    ...(portSpecialties[portId] || []),
  ]);
};

const createMarketEntry = (
  portId: string,
  goodId: TradeGoodId,
  specialties: Set<TradeGoodId>,
) => {
  const seed = hash(portId + ':' + goodId);
  const specialty = specialties.has(goodId);
  const capacity = specialty ? 180 + seed % 81 : 90 + seed % 61;
  const stock = !specialty && seed % 9 === 0
    ? 0
    : specialty
      ? Math.floor(capacity * (0.68 + (seed % 25) / 100))
      : 12 + seed % 42;
  return { stock, capacity, specialty };
};

const createPortMarket = (portId: string) => {
  const specialties = getPortSpecialties(portId);
  const entries: Record<string, { stock: number; capacity: number; specialty: boolean }> = {};
  (Object.keys(tradeGoods) as TradeGoodId[]).forEach((goodId) => {
    entries[goodId] = createMarketEntry(portId, goodId, specialties);
  });
  state.tradeMarketStocks[portId] = entries;
  return entries;
};

// Saves made before new trade goods were added contain only the old goods.
// Migrate each port lazily, preserving every existing stock value and creating
// deterministic starting stock only for goods absent from that save.
const getPortMarket = (portId: string) => {
  const savedMarket: unknown = state.tradeMarketStocks[portId];
  const market: Record<string, { stock: number; capacity: number; specialty: boolean }> =
    savedMarket && typeof savedMarket === 'object' && !Array.isArray(savedMarket)
      ? savedMarket as Record<string, { stock: number; capacity: number; specialty: boolean }>
      : {};
  const specialties = getPortSpecialties(portId);
  (Object.keys(tradeGoods) as TradeGoodId[]).forEach((goodId) => {
    const entry = market[goodId];
    if (!entry || !Number.isFinite(entry.stock) || !Number.isFinite(entry.capacity) || typeof entry.specialty !== 'boolean') {
      market[goodId] = createMarketEntry(portId, goodId, specialties);
    }
  });
  state.tradeMarketStocks[portId] = market;
  return market;
};

// A port keeps each good's quoted unit price fixed for the entire shopping
// session. Stock still decreases after every purchase, but prices are refreshed
// only when the player leaves the market or dispatches the ship.
const lockedPrices = new Map<string, number>();

export const clearMarketPriceSession = (portId: string): void => {
  const prefix = `${portId}:`;
  for (const key of lockedPrices.keys()) {
    if (key.startsWith(prefix)) lockedPrices.delete(key);
  }
};

export const getMarketQuote = (portId: string, goodId: TradeGoodId, selling = false): MarketQuote => {
  const port = getPortData(portId);
  const entry = getPortMarket(portId)[goodId];
  const stockRatio = Math.min(1.5, entry.stock / Math.max(1, entry.capacity));
  const scarcityFactor = Math.max(0.62, Math.min(2.15, 1.82 - stockRatio * 1.18));
  const day = Math.floor(state.timePassed / 1440);
  const wave = 1 + Math.sin((day + hash(`${portId}:${goodId}`) % 31) * 0.47) * 0.09;
  const base = port.isSupplyPort
    ? tradeGoods[goodId].basePrice
    : getTradePrice(goodId, port.marketId, port.economy, false);
  const calculatedPrice = Math.max(1, Math.round(base * scarcityFactor * wave));
  const quoteKey = `${portId}:${goodId}`;
  if (!lockedPrices.has(quoteKey)) lockedPrices.set(quoteKey, calculatedPrice);
  const buyPrice = lockedPrices.get(quoteKey)!;
  return {
    price: selling ? Math.max(1, Math.round(buyPrice * 0.72)) : buyPrice,
    stock: entry.stock,
    capacity: entry.capacity,
    specialty: entry.specialty,
    available: entry.stock > 0,
  };
};

export interface MarketBatchPurchase {
  unitPrice: number;
  quantity: number;
  total: number;
}

/**
 * A purchase is one market transaction: capture one unit price, calculate the
 * whole batch total, then change stock once after every validation succeeds.
 */
export const buyMarketBatch = (
  portId: string,
  goodId: TradeGoodId,
  quantity: number,
  maxTotal = Number.POSITIVE_INFINITY,
): MarketBatchPurchase | null => {
  if (!Number.isInteger(quantity) || quantity <= 0) return null;
  const quote = getMarketQuote(portId, goodId);
  if (!quote.available || quote.stock < quantity) return null;

  const unitPrice = quote.price;
  const total = unitPrice * quantity;
  if (total > maxTotal) return null;

  getPortMarket(portId)[goodId].stock -= quantity;
  return { unitPrice, quantity, total };
};

export const buyFromMarket = (portId: string, goodId: TradeGoodId, quantity: number): boolean =>
  buyMarketBatch(portId, goodId, quantity) !== null;

export const sellToMarket = (portId: string, goodId: TradeGoodId, quantity: number): void => {
  if (!Number.isFinite(quantity) || quantity <= 0) return;
  const entry = getPortMarket(portId)[goodId];
  entry.stock = Math.min(Math.floor(entry.capacity * 1.5), entry.stock + quantity);
};

export const advanceTradeMarketDay = (): void => {
  Object.entries(state.tradeMarketStocks).forEach(([portId, entries]) => {
    const port = getPortData(portId);
    if (port.isSupplyPort) return;
    (Object.keys(tradeGoods) as TradeGoodId[]).forEach((goodId) => {
      const entry = entries[goodId];
      if (!entry) return;
      const restock = entry.specialty ? 9 : 2;
      const day = Math.floor(state.timePassed / 1440);
      const demand = hash(`${portId}:${goodId}:${day}`) % 5;
      entry.stock = Math.min(entry.capacity, Math.max(0, entry.stock + restock - demand));
    });
  });
};
