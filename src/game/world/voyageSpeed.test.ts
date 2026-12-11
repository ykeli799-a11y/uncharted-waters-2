import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { Ship } from './fleets';
import type { Sailor } from '../../data/sailorData';

const { getShipSpeedMock } = vi.hoisted(() => ({ getShipSpeedMock: vi.fn() }));
vi.mock('./shipSpeed', () => ({
  default: (...args: unknown[]) => getShipSpeedMock(...args),
}));

vi.mock('../../data/shipData', () => ({
  shipData: { test: { durability: 100 } },
}));

import { getCurrentSpeedFactor, getVoyageSpeed, VOYAGE_SPEED_RULES } from './voyageSpeed';

const ship = { id: 'test', name: 'Test', crew: 5, cargo: [], durability: 100 } as Ship;
const captain = { navigationLevel: 1, stats: { seamanship: 75 } } as Sailor;
const calmWind = { direction: 0, speed: 0 };
const noCurrent = { direction: 0, speed: 0 };

describe('shared trade-voyage speed policy', () => {
  beforeEach(() => getShipSpeedMock.mockReset());

  test('applies a tail current as a bonus and a head current as resistance', () => {
    const tail = getCurrentSpeedFactor({ direction: 0, speed: 5 }, 0);
    const head = getCurrentSpeedFactor({ direction: 4, speed: 5 }, 0);
    expect(tail).toBeGreaterThan(1);
    expect(head).toBeLessThan(1);
  });

  test('halves raw ship speed for the slower trade simulation', () => {
    getShipSpeedMock.mockReturnValue(20);
    const speed = getVoyageSpeed(ship, captain, 0, calmWind, noCurrent);
    expect(speed).toBe(10);
    expect(VOYAGE_SPEED_RULES.tradeSimulationSpeedFactor).toBe(0.5);
  });

  test('caps every dispatched ship at 15 knots after weather and simulation scaling', () => {
    getShipSpeedMock.mockReturnValue(40);
    const speed = getVoyageSpeed(
      ship,
      captain,
      0,
      calmWind,
      { direction: 0, speed: 10 },
    );
    expect(speed).toBe(VOYAGE_SPEED_RULES.maximumKnots);
    expect(speed).toBe(15);
  });

  test('applies durability and simulation scaling to damaged ships', () => {
    getShipSpeedMock.mockReturnValue(20);
    const damagedShip = { ...ship, durability: 50 };
    const speed = getVoyageSpeed(
      damagedShip,
      captain,
      0,
      calmWind,
      noCurrent,
    );
    expect(speed).toBe(5);
  });
});
