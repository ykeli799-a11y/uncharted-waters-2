import type { Position } from '../../types';
import { WORLD_MAP_COLUMNS } from '../../constants';
import { getFromToAccountingForWrapAround } from './sharedUtils';

type HeapNode = { index: number; cost: number };

const push = (heap: HeapNode[], node: HeapNode) => {
  heap.push(node);
  let index = heap.length - 1;
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2);
    if (heap[parent].cost <= node.cost) break;
    heap[index] = heap[parent];
    index = parent;
  }
  heap[index] = node;
};

const pop = (heap: HeapNode[]): HeapNode | undefined => {
  if (!heap.length) return undefined;
  const first = heap[0];
  const last = heap.pop()!;
  if (heap.length) {
    let index = 0;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      if (left >= heap.length) break;
      const child =
        right < heap.length && heap[right].cost < heap[left].cost
          ? right
          : left;
      if (heap[child].cost >= last.cost) break;
      heap[index] = heap[child];
      index = child;
    }
    heap[index] = last;
  }
  return first;
};

const nearestWaterCandidates = (
  position: Position,
  rows: number,
  collisionAt: (position: Position) => boolean,
): Array<{ position: Position; distance: number }> => {
  const originX = ((Math.round(position.x) % WORLD_MAP_COLUMNS) + WORLD_MAP_COLUMNS) % WORLD_MAP_COLUMNS;
  const originY = Math.round(position.y);
  const candidates: Array<{ position: Position; distance: number }> = [];

  // A port marker can be surrounded by several separate-looking water
  // pockets (especially around rivers and narrow straits). Do not commit to
  // the first nearby water tile: it may be an isolated pocket.
  for (let dy = -48; dy <= 48; dy += 1) {
    for (let dx = -48; dx <= 48; dx += 1) {
      const x = (originX + dx + WORLD_MAP_COLUMNS) % WORLD_MAP_COLUMNS;
      const y = originY + dy;
      if (y < 0 || y >= rows) continue;
      if (collisionAt({ x, y })) continue;
      candidates.push({
        position: { x, y },
        distance: Math.hypot(dx, dy),
      });
    }
  }

  return candidates.sort((a, b) => a.distance - b.distance);
};

const heuristic = (x: number, y: number, end: Position) => {
  const rawX = Math.abs(end.x - x);
  const dx = Math.min(rawX, WORLD_MAP_COLUMNS - rawX);
  const dy = Math.abs(end.y - y);
  const diagonal = Math.min(dx, dy);
  return dx + dy + (Math.SQRT2 - 2) * diagonal;
};

/**
 * Finds a navigable route across the original world tilemap.
 * Land collision is checked for every tile; diagonal corner-cutting is forbidden.
 */
export const findSeaRoute = (
  start: Position,
  end: Position,
  rows: number,
  collisionAt: (position: Position) => boolean,
): Position[] | undefined => {
  const fromCandidates = nearestWaterCandidates(start, rows, collisionAt).slice(0, 64);
  const toCandidates = nearestWaterCandidates(end, rows, collisionAt).slice(0, 64);
  if (!fromCandidates.length || !toCandidates.length) return undefined;

  const total = WORLD_MAP_COLUMNS * rows;
  const targetIndices = new Uint8Array(total);
  for (const candidate of toCandidates) {
    const { x, y } = candidate.position;
    targetIndices[y * WORLD_MAP_COLUMNS + x] = 1;
  }

  const costs = new Float64Array(total);
  costs.fill(Number.POSITIVE_INFINITY);
  const parents = new Int32Array(total);
  parents.fill(-1);
  const closed = new Uint8Array(total);
  const heap: HeapNode[] = [];
  const directions = [
    [-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1],
    [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2], [1, 1, Math.SQRT2],
  ];

  // Multi-source A*: seed every nearby water tile. This allows the search to
  // bypass a nearest-but-isolated inlet and use another valid coastal opening.
  for (const candidate of fromCandidates) {
    const { x, y } = candidate.position;
    const index = y * WORLD_MAP_COLUMNS + x;
    if (candidate.distance >= costs[index]) continue;
    costs[index] = candidate.distance;
    push(heap, {
      index,
      cost: candidate.distance + Math.max(
        0,
        heuristic(x, y, end) - 48 * Math.SQRT2,
      ),
    });
  }

  let visited = 0;
  while (heap.length && visited < total) {
    const current = pop(heap)!;
    if (closed[current.index]) continue;
    closed[current.index] = 1;
    visited += 1;

    if (targetIndices[current.index]) {
      const path: Position[] = [];
      let index = current.index;
      while (index !== -1) {
        path.push({
          x: index % WORLD_MAP_COLUMNS,
          y: Math.floor(index / WORLD_MAP_COLUMNS),
        });
        index = parents[index];
      }
      path.reverse();
      const first = path[0];
      const last = path[path.length - 1];
      if (!first || !last) return undefined;
      return [
        start,
        ...(first.x === start.x && first.y === start.y ? [] : [first]),
        ...path.slice(1, -1),
        ...(last.x === end.x && last.y === end.y ? [] : [last]),
        end,
      ];
    }

    const x = current.index % WORLD_MAP_COLUMNS;
    const y = Math.floor(current.index / WORLD_MAP_COLUMNS);
    const currentCost = costs[current.index];

    for (const [dx, dy, stepCost] of directions) {
      const nextX = (x + dx + WORLD_MAP_COLUMNS) % WORLD_MAP_COLUMNS;
      const nextY = y + dy;
      if (nextY < 0 || nextY >= rows) continue;
      const next = { x: nextX, y: nextY };
      const nextIndex = nextY * WORLD_MAP_COLUMNS + nextX;
      if (closed[nextIndex] || collisionAt(next)) continue;

      if (dx !== 0 && dy !== 0) {
        if (
          collisionAt({ x: (x + dx + WORLD_MAP_COLUMNS) % WORLD_MAP_COLUMNS, y }) ||
          collisionAt({ x, y: nextY })
        ) continue;
      }

      const nextCost = currentCost + stepCost;
      if (nextCost >= costs[nextIndex]) continue;
      costs[nextIndex] = nextCost;
      parents[nextIndex] = current.index;
      push(heap, {
        index: nextIndex,
        cost: nextCost + Math.max(
          0,
          heuristic(nextX, nextY, end) - 48 * Math.SQRT2,
        ),
      });
    }
  }

  return undefined;
};

export const getPositionAlongSeaRoute = (
  route: Position[],
  progress: number,
): Position => {
  if (route.length < 2) return route[0] || { x: 0, y: 0 };
  const segments: number[] = [];
  let total = 0;

  for (let i = 1; i < route.length; i += 1) {
    const dx = getFromToAccountingForWrapAround(route[i - 1].x, route[i].x);
    const dy = route[i].y - route[i - 1].y;
    const length = Math.hypot(dx, dy);
    segments.push(length);
    total += length;
  }

  let remaining = Math.max(0, Math.min(1, progress)) * total;
  for (let i = 0; i < segments.length; i += 1) {
    if (remaining <= segments[i] || i === segments.length - 1) {
      const fraction = segments[i] === 0 ? 0 : remaining / segments[i];
      const dx = getFromToAccountingForWrapAround(route[i].x, route[i + 1].x);
      return {
        x: ((route[i].x + dx * fraction) % WORLD_MAP_COLUMNS + WORLD_MAP_COLUMNS) % WORLD_MAP_COLUMNS,
        y: route[i].y + (route[i + 1].y - route[i].y) * fraction,
      };
    }
    remaining -= segments[i];
  }
  return route[route.length - 1];
};


export const getSeaRouteLength = (route: Position[]): number => {
  let total = 0;
  for (let index = 1; index < route.length; index += 1) {
    const dx = getFromToAccountingForWrapAround(route[index - 1].x, route[index].x);
    const dy = route[index].y - route[index - 1].y;
    total += Math.hypot(dx, dy);
  }
  return total;
};

export const getPositionAtSeaRouteDistance = (
  route: Position[],
  distance: number,
): Position => {
  if (!route.length) return { x: 0, y: 0 };
  let remaining = Math.max(0, distance);
  for (let index = 1; index < route.length; index += 1) {
    const from = route[index - 1];
    const to = route[index];
    const dx = getFromToAccountingForWrapAround(from.x, to.x);
    const dy = to.y - from.y;
    const segmentLength = Math.hypot(dx, dy);
    if (remaining <= segmentLength || index === route.length - 1) {
      const fraction = segmentLength === 0 ? 0 : Math.min(1, remaining / segmentLength);
      return {
        x: ((from.x + dx * fraction) % WORLD_MAP_COLUMNS + WORLD_MAP_COLUMNS) % WORLD_MAP_COLUMNS,
        y: from.y + dy * fraction,
      };
    }
    remaining -= segmentLength;
  }
  return route[route.length - 1];
};

export const getSeaRouteHeading = (route: Position[], distance: number): number => {
  if (route.length < 2) return 0;
  let remaining = Math.max(0, distance);
  for (let index = 1; index < route.length; index += 1) {
    const from = route[index - 1];
    const to = route[index];
    const dx = getFromToAccountingForWrapAround(from.x, to.x);
    const dy = to.y - from.y;
    const segmentLength = Math.hypot(dx, dy);
    if (remaining <= segmentLength || index === route.length - 1) {
      const angle = Math.atan2(dx, -dy);
      return ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
    }
    remaining -= segmentLength;
  }
  return 0;
};
