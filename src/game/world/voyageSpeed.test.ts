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

describe('shared voyage speed policy', () => {
  beforeEach(() => getShipSpeedMock.mockReset());

  test('applies a tail current as a bonus and a head current as resistance', () => {
    const tail = getCurrentSpeedFactor({ direction: 0, speed: 5 }, 0);
    const head = getCurrentSpeedFactor({ direction: 4, speed: 5 }, 0);
    expect(tail).toBeGreaterThan(1);
    expect(head).toBeLessThan(1);
  });

  test('clamps the combined hull, durability and current result to the shared ceiling', () => {
    getShipSpeedMock.mockReturnValue(40);
    const speed = getVoyageSpeed(
      ship,
      captain,
      0,
      calmWind,
      { direction: 0, speed: 10 },
    );
    expect(speed).toBe(VOYAGE_SPEED_RULES.maximumKnots);
  });

  test('uses the same calculation for a damaged ship without ship-number rules', () => {
    getShipSpeedMock.mockReturnValue(20);
    const damagedShip = { ...ship, durability: 50 };
    const speed = getVoyageSpeed(
      damagedShip,
      captain,
      0,
      calmWind,
      { direction: 4, speed: 0 },
    );
    expect(speed).toBe(10);
  });
});
