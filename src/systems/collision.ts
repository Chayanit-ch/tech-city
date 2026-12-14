export const WORLD_BOUNDS = { minX: -17, maxX: 17, minZ: -23, maxZ: 18 };

export interface Obstacle {
  position: [number, number, number];
  radius: number;
}

export function clampToBounds(x: number, z: number): [number, number] {
  return [
    Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, x)),
    Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, z)),
  ];
}

export function resolveObstacles(
  x: number,
  z: number,
  playerRadius: number,
  obstacles: Obstacle[]
): [number, number] {
  let px = x;
  let pz = z;
  for (const ob of obstacles) {
    const dx = px - ob.position[0];
    const dz = pz - ob.position[2];
    const dist = Math.sqrt(dx * dx + dz * dz);
    const minDist = ob.radius + playerRadius;
    if (dist < minDist && dist > 0.0001) {
      const push = (minDist - dist) / dist;
      px += dx * push;
      pz += dz * push;
    }
  }
  return [px, pz];
}
