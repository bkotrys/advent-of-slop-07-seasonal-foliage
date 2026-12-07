import './style.css';
import { createWorld } from './scene';
import { Ambience } from './ambience';
import { drawIcon } from './icons';
import { seasons } from './seasons';
import { fieldDate, seasonAt, climate, clamp } from './year';

function el<E extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as E;
}
const canvas = el<HTMLCanvasElement>('world'),
  load = el('loading'),
  cycle = el<HTMLButtonElement>('cycle');
const speed = el<HTMLSelectElement>('speed');
speed.value = '1';
let cycleRate = 1;
speed.addEventListener('change', () => {
  cycleRate = Number(speed.value);
});
const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
  sound = new Ambience();
// Phase zero is spring bud break, the starting point for every visit.
let year = 0,
  playing = !reduce.matches,
  wind = !reduce.matches,
  visibleSeason = -1;
let skip: { from: number; to: number; duration: number; elapsed: number } | undefined;
let lastTime = 0,
  lastPanel = -1,
  raf = 0,
  lost = false;
const options = seasons.map((season, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = season.name;
  b.setAttribute('aria-label', 'Advance to ' + season.name);
  b.addEventListener('click', () => {
    let to = Math.floor(year / 4) * 4 + i;
    if (to < year - 0.005) to += 4;
    if (seasonAt(year) === i && Math.abs(to - year) > 3.49) {
      skip = undefined;
      return;
    }
    skip = { from: year, to, duration: reduce.matches ? 0.001 : 1.1 + Math.max(0, to - year) * 1.5, elapsed: 0 };
    transport();
    el('announce').textContent = 'Advancing to ' + season.name;
  });
  el('seasons').append(b);
  return b;
});
function transport() {
  const label = playing || skip ? 'Pause seasonal cycle' : 'Play seasonal cycle';
  cycle.setAttribute('aria-label', label);
  cycle.title = label;
  cycle.setAttribute('aria-pressed', String(playing || !!skip));
  drawIcon(cycle.querySelector('canvas')!, playing || skip ? 'pause' : 'play');
  el('motion').setAttribute('aria-pressed', String(wind));
  el('motion').querySelector('span')!.textContent = wind ? 'On' : 'Off';
}
cycle.addEventListener('click', () => {
  playing = skip ? false : !playing;
  skip = undefined;
  transport();
});
document.querySelectorAll<HTMLCanvasElement>('[data-icon]').forEach((c) => drawIcon(c, c.dataset.icon!));
transport();
const tools = el('tools'),
  toggle = el<HTMLButtonElement>('tools-open');
function openTools(open: boolean) {
  tools.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.onclick = () => openTools(!!tools.hidden);
document.addEventListener('click', (e) => {
  const path = e.composedPath();
  if (!path.includes(tools) && !path.includes(toggle)) openTools(false);
  const advent = el<HTMLDetailsElement>('advent');
  if (!path.includes(advent)) advent.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!tools.hidden) {
      openTools(false);
      toggle.focus();
    }
    el<HTMLDetailsElement>('advent').open = false;
  }
});
el('motion').onclick = () => {
  wind = !wind;
  transport();
};
el('sound').onclick = async () => {
  const on = await sound.toggle();
  el('sound').setAttribute('aria-pressed', String(on));
  el('sound').querySelector('span')!.textContent = on ? 'On' : 'Off';
};
const full = el<HTMLButtonElement>('full');
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    full.querySelector('span')!.textContent = 'Unavailable';
    el('announce').textContent = 'Full screen is unavailable.';
  }
};
document.addEventListener('fullscreenchange', () => {
  full.querySelector('span')!.textContent = '⛶';
  full.firstChild!.textContent = document.fullscreenElement ? 'Exit full screen ' : 'Full screen ';
});
reduce.addEventListener('change', () => {
  playing = !reduce.matches;
  wind = !reduce.matches;
  skip = undefined;
  transport();
});
function showSeason() {
  const i = seasonAt(year);
  if (i === visibleSeason) return;
  visibleSeason = i;
  const s = seasons[i]!;
  el('season-mark').textContent = s.mark;
  el('phase').textContent = s.term;
  document.documentElement.style.setProperty('--accent', s.color);
  sound.setSeason(s.id);
  options.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
}
function run() {
  const world = createWorld(canvas, year);
  load.hidden = true;
  el('out').onclick = () => world.zoom(1.22);
  el('in').onclick = () => world.zoom(1 / 1.22);
  el('home').onclick = world.home;
  function tick(now: number) {
    if (lost || document.hidden) return;
    const dt = lastTime ? clamp((now - lastTime) / 1000, 0, 0.2) : 0;
    lastTime = now;
    if (skip) {
      const s = skip;
      s.elapsed += dt;
      const t = Math.min(1, s.elapsed / s.duration);
      year = s.from + (s.to - s.from) * t * t * (3 - 2 * t);
      if (t >= 1) {
        skip = undefined;
        transport();
      }
    } else if (playing) year += (dt * cycleRate) / 29;
    const view = world.draw(year, dt, wind);
    showSeason();
    if (now - lastPanel > 160 || lastPanel < 0) {
      lastPanel = now;
      const c = climate(year);
      const sky =
        view.snowing > 0.12
          ? 'Snowfall'
          : view.rain > 0.36
            ? 'Rain'
            : view.rain > 0.18
              ? 'Drizzle'
              : c.mist > 0.52
                ? 'Mist'
                : 'Clear';
      el('readings').textContent = fieldDate(year) + ' · ' + c.temperature.toFixed(1) + ' °C · ' + sky;
      el('meteo').textContent =
        c.wind.toFixed(1) +
        ' m/s wind · ' +
        Math.round(c.humidity) +
        '% RH · ' +
        Math.round(view.snow * 100) +
        '% snow cover';
      el('home').textContent = view.zoom.toFixed(1) + '×';
    }
    raf = requestAnimationFrame(tick);
  }
  const start = () => {
    lastTime = 0;
    cancelAnimationFrame(raf);
    if (!document.hidden && !lost) raf = requestAnimationFrame(tick);
  };
  document.addEventListener('visibilitychange', () => {
    sound.visibility();
    start();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    cancelAnimationFrame(raf);
    load.hidden = false;
    load.textContent = 'Restoring the rooftop…';
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    load.hidden = true;
    start();
  });
  // Draw once even in an initially hidden tab. Resume the clock when the tab is visible.
  world.draw(year, 0, wind);
  showSeason();
  el('readings').textContent = fieldDate(year);
  start();
}
requestAnimationFrame(() => {
  try {
    run();
  } catch (error) {
    console.error(error);
    load.hidden = false;
    load.textContent = 'This rooftop needs WebGL 2. Enable graphics acceleration in your browser and reload.';
    document.querySelector<HTMLElement>('.controls')!.hidden = true;
  }
});
