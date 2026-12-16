const JOYSTICK_KEY = 'hollowmere.joystick';

export function joystickEnabled(): boolean {
  const saved = localStorage.getItem(JOYSTICK_KEY);
  return saved ? saved === '1' : matchMedia('(pointer: coarse)').matches;
}

export function saveJoystick(on: boolean) {
  localStorage.setItem(JOYSTICK_KEY, on ? '1' : '0');
}
