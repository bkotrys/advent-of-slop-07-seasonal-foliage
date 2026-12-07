const marks: Record<string, string> = {
  tools: 'M3 6H10 M14 6H21 M3 12H4 M8 12H21 M3 18H14 M18 18H21 M10 4H14V8H10Z M4 10H8V14H4Z M14 16H18V20H14Z',
  logo: 'M3 5H13L21 2V12L12 21H3Z M3 21L16 8 M8 16V10 M8 16H14',
  play: 'M7 4L20 12L7 20Z',
  pause: 'M7 5V19 M16 5V19',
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
