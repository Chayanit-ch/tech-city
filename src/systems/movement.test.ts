import { describe, expect, it } from "vitest";
import { cameraRelativeMove } from "./movement";

function forwardForYawDeg(yawDeg: number) {
  // A camera's "forward" vector as it orbits around the player: at yaw 0 it
  // looks toward -Z (north); rotating yaw sweeps it around the Y axis.
  const rad = (yawDeg * Math.PI) / 180;
  return { x: Math.sin(rad), z: -Math.cos(rad) };
}

describe("cameraRelativeMove", () => {
  it.each([0, 90, 180, 270])("pressing forward always moves away from the camera at yaw %d°", (yaw) => {
    const forward = forwardForYawDeg(yaw);
    const move = cameraRelativeMove(forward, 0, -1); // "W" pressed: rawZ = -1
    // Moving "away from the camera" means moving along +forward.
    expect(move.x).toBeCloseTo(forward.x, 5);
    expect(move.z).toBeCloseTo(forward.z, 5);
  });

  it.each([0, 90, 180, 270])("pressing backward always moves toward the camera at yaw %d°", (yaw) => {
    const forward = forwardForYawDeg(yaw);
    const move = cameraRelativeMove(forward, 0, 1); // "S" pressed
    expect(move.x).toBeCloseTo(-forward.x, 5);
    expect(move.z).toBeCloseTo(-forward.z, 5);
  });

  it("pressing right moves along the camera's right vector", () => {
    const forward = { x: 0, z: -1 }; // looking toward -Z (north)
    const move = cameraRelativeMove(forward, 1, 0); // "D" pressed
    expect(move.x).toBeCloseTo(1, 5);
    expect(move.z).toBeCloseTo(0, 5);
  });

  it("pressing left moves opposite the camera's right vector", () => {
    const forward = { x: 0, z: -1 };
    const move = cameraRelativeMove(forward, -1, 0); // "A" pressed
    expect(move.x).toBeCloseTo(-1, 5);
    expect(move.z).toBeCloseTo(0, 5);
  });

  it("normalizes a non-unit forward vector before use", () => {
    const forward = { x: 0, z: -5 }; // same direction as (0,-1), just not unit length
    const move = cameraRelativeMove(forward, 0, -1);
    expect(move.x).toBeCloseTo(0, 5);
    expect(move.z).toBeCloseTo(-1, 5);
  });

  it("falls back to a fixed forward if given a degenerate (straight up/down) vector", () => {
    const move = cameraRelativeMove({ x: 0, z: 0 }, 0, -1);
    expect(Number.isFinite(move.x)).toBe(true);
    expect(Number.isFinite(move.z)).toBe(true);
  });
});
