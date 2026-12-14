export const joystickVector = { x: 0, y: 0 };
export const touchInteract = { pressed: false };

export function setJoystickVector(x: number, y: number) {
  joystickVector.x = x;
  joystickVector.y = y;
}

export function resetJoystick() {
  joystickVector.x = 0;
  joystickVector.y = 0;
}
