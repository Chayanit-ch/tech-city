import { clampToBounds, resolveObstacles, type Obstacle } from "./collision";

export const PLAYER_RADIUS = 0.32;
export const PLAYER_SPEED = 5.2;

export function stepMovement(
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  delta: number,
  obstacles: Obstacle[]
): [number, number] {
  let nx = x + dirX * PLAYER_SPEED * delta;
  let nz = z + dirZ * PLAYER_SPEED * delta;
  [nx, nz] = resolveObstacles(nx, nz, PLAYER_RADIUS, obstacles);
  [nx, nz] = clampToBounds(nx, nz);
  return [nx, nz];
}
