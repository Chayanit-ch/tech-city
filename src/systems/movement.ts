export interface Vec2 {
  x: number;
  z: number;
}

/** Projects a (possibly 3D-derived) "camera looks this way" vector onto the
 *  ground plane and normalizes it. Falls back to "north" if given a
 *  degenerate (straight down/up) vector. */
export function flattenForward(forward: Vec2): Vec2 {
  const len = Math.hypot(forward.x, forward.z);
  if (len < 1e-6) return { x: 0, z: -1 };
  return { x: forward.x / len, z: forward.z / len };
}

/** The "right" direction relative to a ground-plane forward vector, i.e.
 *  `normalize(cross(forward, up))` with up = (0,1,0). */
export function rightFromForward(forward: Vec2): Vec2 {
  return { x: -forward.z, z: forward.x };
}

/**
 * Turns raw WASD/joystick input into a world-space direction that's relative
 * to where the camera is currently looking: rawZ<0 ("forward" pressed) always
 * moves away from the camera, rawX>0 ("right" pressed) always moves to the
 * camera's right — regardless of how far the camera has been orbited.
 */
export function cameraRelativeMove(cameraForward: Vec2, rawX: number, rawZ: number): Vec2 {
  const f = flattenForward(cameraForward);
  const r = rightFromForward(f);
  return {
    x: -rawZ * f.x + rawX * r.x,
    z: -rawZ * f.z + rawX * r.z,
  };
}
