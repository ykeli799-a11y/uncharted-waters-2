import { shipData } from '../../data/shipData';
import type { Sailor } from '../../data/sailorData';
import type { Velocity } from '../../state/state';
import type { Ship } from './fleets';
import getShipSpeed from './shipSpeed';

// Trade voyages run at a deliberately reduced simulation scale. The original
// sailing formula is retained for ship-to-ship differences, but its raw output
// is too high for the slower, visible dispatch-trading loop.
export const VOYAGE_SPEED_RULES = {
  maximumKnots: 15,
  tradeSimulationSpeedFactor: 0.5,
  minimumDurabilityFactor: 0.35,
  maximumDurabilityFactor: 1,
  currentEffectPerStrength: 0.035,
  minimumCurrentFactor: 0.55,
  maximumCurrentFactor: 1.35,
} as const;

export const getCurrentSpeedFactor = (
  current: Velocity,
  heading: number,
): number => {
  const alignment = Math.cos(((current.direction - heading) * Math.PI) / 4);
  return Math.max(
    VOYAGE_SPEED_RULES.minimumCurrentFactor,
    Math.min(
      VOYAGE_SPEED_RULES.maximumCurrentFactor,
      1 + alignment * current.speed * VOYAGE_SPEED_RULES.currentEffectPerStrength,
    ),
  );
};

export const getVoyageSpeed = (
  ship: Ship,
  captain: Pick<Sailor, 'navigationLevel' | 'stats'>,
  heading: number,
  wind: Velocity,
  current: Velocity,
): number => {
  const durabilityFactor = Math.max(
    VOYAGE_SPEED_RULES.minimumDurabilityFactor,
    Math.min(
      VOYAGE_SPEED_RULES.maximumDurabilityFactor,
      ship.durability / shipData[ship.id].durability,
    ),
  );
  const hullSpeed = getShipSpeed(ship, captain, heading, wind);
  const currentFactor = getCurrentSpeedFactor(current, heading);
  const simulatedKnots =
    hullSpeed *
    durabilityFactor *
    currentFactor *
    VOYAGE_SPEED_RULES.tradeSimulationSpeedFactor;

  return Math.min(VOYAGE_SPEED_RULES.maximumKnots, simulatedKnots);
};
