const marks: Record<string, string> = {
  logo: 'M3 5H13L21 2V12L12 21H3Z M3 21L16 8 M8 16V10 M8 16H14',
  pin: 'M19 10C19 15 12 21 12 21S5 15 5 10A7 7 0 1 1 19 10Z M14 10A2 2 0 1 1 10 10A2 2 0 0 1 14 10Z',
  compare: 'M3 5H21V19H3Z M12 3V21 M6 9H9 M6 12H9 M6 15H9',
  mute: 'M3 9H7L12 5V19L7 15H3Z M16 10L21 15 M21 10L16 15',
  sound: 'M3 9H7L12 5V19L7 15H3Z M15 9Q19 12 15 15 M18 6Q25 12 18 18',
  scope: 'M3 9V4H8 M16 4H21V9 M21 15V20H16 M8 20H3V15 M16 12A4 4 0 1 1 8 12A4 4 0 0 1 16 12Z',
  scan: 'M3 9V4H8 M16 4H21V9 M21 15V20H16 M8 20H3V15 M2 12H22',
  check: 'M4 12L9 17L20 6',
  play: 'M7 4L20 12L7 20Z',
  pause: 'M7 5V19 M16 5V19',
  wind: 'M2 9H13C17 9 17 3 13 3 M2 13H19C23 13 23 7 19 7 M5 17H12C16 17 16 22 12 22',
  thermo: 'M10 14V5A2.5 2.5 0 0 1 15 5V14A5 5 0 1 1 10 14Z M12.5 17V9 M17 6H20 M17 10H19',
  drop: 'M12 2C10 6 5 11 5 15A7 7 0 0 0 19 15C19 11 14 6 12 2Z M8 15Q8.5 18 11 18',
};
export function drawIcon(canvas: HTMLCanvasElement, name: string) {
  canvas.width = canvas.height = 80;
  const context = canvas.getContext('2d');
  const path = marks[name];
  if (!context || !path) return;
  context.scale(80 / 24, 80 / 24);
  context.lineWidth = name === 'logo' ? 2.3 : 1.65;
  context.strokeStyle = getComputedStyle(canvas).color;
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.stroke(new Path2D(path));
}
