import './style.css';
import { art, seasons, type SeasonId, type Season } from './seasons';
import { drawIcon } from './icons';
import { atmosphere } from './weather';
import { Ambience } from './ambience';

function byId<T extends HTMLElement = HTMLElement>(id: string) {
  const element = document.getElementById(id);
  if (!element) throw new Error('Missing observatory instrument ' + id);
  return element as T;
}
const storageKey = 'canopy-os-field-journal-v1';
function readJournal(): Set<SeasonId> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (Array.isArray(stored)) return new Set(seasons.filter((s) => stored.includes(s.id)).map((s) => s.id));
  } catch {
    /* Private browsing still supports an in-memory journal. */
  }
  return new Set();
}
const journal = byId<HTMLDialogElement>('journal');
const scan = byId<HTMLButtonElement>('scan');
const viewport = byId('viewport');
const plate = byId('plate');
const scene = byId<HTMLImageElement>('scene');
const other = byId<HTMLImageElement>('other-scene');
const sample = byId<HTMLImageElement>('sample');
const compare = byId<HTMLButtonElement>('compare');
const wipe = byId<HTMLInputElement>('wipe');
const cycle = byId<HTMLButtonElement>('cycle');
const motion = byId<HTMLButtonElement>('motion');
const sound = byId<HTMLButtonElement>('sound');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const air = atmosphere(byId<HTMLCanvasElement>('weather'));
const soundscape = new Ambience();
let selected = 2;
let records = readJournal();
let comparing = false,
  playing = false,
  moving = !reduced.matches;
let scanTimer = 0,
  cycleTimer = 0;
const seasonButtons: HTMLButtonElement[] = [];
const cycleLength = 6500;
function current() {
  return seasons[selected]!;
}
function previous() {
  return seasons[(selected + seasons.length - 1) % seasons.length]!;
}
function say(text: string) {
  byId('message').textContent = text;
}
function icon(button: HTMLElement, name: string) {
  const canvas = button.querySelector('canvas');
  if (canvas) drawIcon(canvas, name);
}
function textSpan(className: string, text: string) {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}
function buildSeasons() {
  for (const [i, s] of seasons.entries()) {
    const b = document.createElement('button');
    b.className = 'season';
    b.dataset.season = s.id;
    b.style.setProperty('--swatch', s.color);
    const img = new Image();
    img.src = art(s.id, 'strip');
    img.alt = '';
    const title = textSpan('season-title', s.name),
      months = textSpan('season-months', s.months);
    const info = textSpan('season-info', '');
    info.append(title, months);
    const symbol = textSpan('glyph', s.mark);
    symbol.lang = 'ja';
    symbol.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('em');
    bar.setAttribute('aria-hidden', 'true');
    b.append(img, textSpan('season-bullet', ''), info, symbol, bar);
    b.addEventListener('click', () => {
      setPlaying(false);
      select(i, true);
    });
    b.addEventListener('keydown', (e) => {
      const key = e.key;
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
      e.preventDefault();
      const next = key === 'Home' ? 0 : key === 'End' ? 3 : (i + (key === 'ArrowLeft' ? 3 : 1)) % 4;
      setPlaying(false);
      select(next, true);
      seasonButtons[next]?.focus();
    });
    seasonButtons.push(b);
    byId('season-list').append(b);
  }
}
function updateRecords() {
  const count = records.size + '/4';
  byId('nav-count').textContent = count;
  byId('foot-count').textContent = count;
  const saved = records.has(current().id);
  scan.classList.toggle('saved', saved);
  byId('scan-label').textContent = saved ? 'View field note' : 'Scan specimen';
  icon(scan, saved ? 'check' : 'scan');
  if (journal.open) renderJournal();
}
function makeEntry(s: Season, index: number) {
  const saved = records.has(s.id);
  const entry = document.createElement('article');
  entry.className = 'entry' + (saved ? '' : ' locked');
  entry.style.setProperty('--season', s.color);
  const image = new Image();
  image.src = art(s.id, 'sample');
  image.alt = saved ? s.sample : '';
  const details = document.createElement('div');
  const date = textSpan('journal-count', s.name + ' / ' + (saved ? s.date : 'Awaiting scan'));
  const title = document.createElement('h3');
  title.id = 'entry-' + s.id;
  title.tabIndex = -1;
  title.textContent = saved ? s.object : s.name + ' specimen';
  const p = document.createElement('p');
  p.textContent = s.finding;
  const visit = document.createElement('button');
  visit.textContent = saved ? 'Revisit season' : 'Inspect ' + s.name.toLowerCase();
  visit.addEventListener('click', () => {
    journal.close();
    setPlaying(false);
    select(index, true);
    scan.focus();
  });
  details.append(date, title);
  if (saved) details.append(p);
  details.append(visit);
  entry.append(image, details);
  return entry;
}
function renderJournal() {
  byId('journal-summary').textContent =
    records.size === 4
      ? 'All four specimens are filed. A year of growth, in four observations.'
      : records.size + ' of 4 specimens filed. Scan each season to collect its field note.';
  byId('journal-list').replaceChildren(...seasons.map(makeEntry));
}
function openJournal() {
  if (journal.open) return;
  setPlaying(false);
  renderJournal();
  journal.showModal();
}
function divider() {
  viewport.style.setProperty('--wipe', wipe.value + '%');
  wipe.setAttribute(
    'aria-valuetext',
    wipe.value +
      ' percent ' +
      previous().name +
      ', ' +
      (100 - Number(wipe.value)) +
      ' percent ' +
      current().name,
  );
}
function updateCompare() {
  viewport.classList.toggle('comparing', comparing);
  compare.setAttribute('aria-pressed', String(comparing));
  byId('comparison').hidden = byId('compare-hud').hidden = !comparing;
  if (comparing) {
    viewport.querySelector('.outgoing')?.remove();
    other.src = art(previous().id);
    byId('other-label').textContent = previous().name;
    byId('current-label').textContent = current().name;
    divider();
  }
  air.setEnabled(moving && !comparing);
  motion.disabled = comparing;
  icon(compare, 'compare');
}
function stopScan() {
  window.clearTimeout(scanTimer);
  scanTimer = 0;
  scan.disabled = false;
  viewport.classList.remove('scanning');
  plate.classList.remove('scanning');
}
function changeScene(s: Season) {
  const next = new URL(art(s.id), document.baseURI).href;
  scene.alt = s.scene;
  if (scene.src === next) return;
  viewport.querySelector('.outgoing')?.remove();
  if (!scene.naturalWidth || reduced.matches || comparing || !moving) {
    scene.src = next;
    return;
  }
  const outgoing = new Image();
  outgoing.src = scene.currentSrc || scene.src;
  outgoing.alt = '';
  outgoing.className = 'scene outgoing';
  scene.after(outgoing);
  scene.src = next;
  void scene
    .decode()
    .then(() => {
      if (!outgoing.isConnected) return;
      const fade = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 520,
        easing: 'ease-out',
        fill: 'forwards',
      });
      fade.onfinish = () => outgoing.remove();
    })
    .catch(() => outgoing.remove());
}
function select(index: number, announce = false) {
  if (index < 0 || index >= seasons.length) return;
  stopScan();
  selected = index;
  const s = current();
  document.documentElement.style.setProperty('--season', s.color);
  changeScene(s);
  sample.src = art(s.id, 'sample');
  sample.alt = s.sample;
  const parts: Record<string, string> = {
    'season-name': s.name,
    phase: s.term,
    'scene-date': s.date,
    temp: s.temp,
    humidity: s.humidity,
    wind: s.wind,
    'weather-name': s.sky,
    note: s.note,
  };
  for (const [id, value] of Object.entries(parts)) byId(id).textContent = value;
  seasonButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)));
  air.setSeason(s.id);
  soundscape.setSeason(s.id);
  updateCompare();
  updateRecords();
  if (announce) say(s.name + '. ' + s.term + '. ' + s.sky + '.');
}
function queueNext() {
  window.clearTimeout(cycleTimer);
  for (const button of seasonButtons)
    button
      .querySelector('em')
      ?.getAnimations()
      .forEach((a) => a.cancel());
  if (!playing) return;
  if (!reduced.matches)
    seasonButtons[selected]?.querySelector('em')?.animate([{ width: '0%' }, { width: '100%' }], {
      duration: cycleLength,
      easing: 'linear',
      fill: 'forwards',
    });
  cycleTimer = window.setTimeout(() => {
    select((selected + 1) % seasons.length, true);
    queueNext();
  }, cycleLength);
}
function setPlaying(value: boolean) {
  playing = value;
  cycle.setAttribute('aria-pressed', String(value));
  cycle.querySelector('span')!.textContent = value ? 'Pause cycle' : 'Play cycle';
  icon(cycle, value ? 'pause' : 'play');
  queueNext();
}
function syncMotion() {
  motion.setAttribute('aria-pressed', String(moving));
  motion.title = moving ? 'Pause weather animation' : 'Animate weather';
  icon(motion, moving ? 'pause' : 'play');
  air.setEnabled(moving && !comparing);
}
function scanSample() {
  setPlaying(false);
  if (records.has(current().id)) {
    openJournal();
    byId('entry-' + current().id).focus();
    return;
  }
  if (scanTimer) return;
  if (comparing) {
    comparing = false;
    updateCompare();
  }
  const s = current();
  scan.disabled = true;
  viewport.classList.add('scanning');
  plate.classList.add('scanning');
  byId('scan-label').textContent = 'Scanning…';
  soundscape.ping(false);
  scanTimer = window.setTimeout(
    () => {
      stopScan();
      for (const id of readJournal()) records.add(id);
      records.add(s.id);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...records]));
      } catch {
        /* Keep this visit's samples. */
      }
      soundscape.ping(true);
      updateRecords();
      say(s.object + ' filed. ' + s.finding + ' ' + records.size + ' of four specimens collected.');
    },
    reduced.matches ? 90 : 1190,
  );
}
buildSeasons();
document
  .querySelectorAll<HTMLCanvasElement>('canvas[data-icon]')
  .forEach((c) => drawIcon(c, c.dataset.icon!));
select(selected);
syncMotion();
compare.addEventListener('click', () => {
  setPlaying(false);
  if (scanTimer) {
    stopScan();
    updateRecords();
  }
  comparing = !comparing;
  wipe.value = '50';
  updateCompare();
  if (comparing) {
    say(
      'Comparing ' +
        previous().name +
        ' with ' +
        current().name +
        '. Drag the divider or use its arrow keys.',
    );
    wipe.focus({ preventScroll: true });
  }
});
wipe.addEventListener('input', divider);
cycle.addEventListener('click', () => {
  if (!playing && comparing) {
    comparing = false;
    updateCompare();
  }
  if (scanTimer) {
    stopScan();
    updateRecords();
  }
  setPlaying(!playing);
});
scan.addEventListener('click', scanSample);
motion.addEventListener('click', () => {
  moving = !moving;
  syncMotion();
});
reduced.addEventListener('change', () => {
  moving = !reduced.matches;
  syncMotion();
  if (playing) queueNext();
});
sound.disabled = !('AudioContext' in window);
sound.addEventListener('click', async () => {
  sound.disabled = true;
  try {
    const on = await soundscape.toggle();
    sound.setAttribute('aria-pressed', String(on));
    sound.title = on ? 'Mute ambient sound' : 'Enable ambient sound';
    icon(sound, on ? 'sound' : 'mute');
  } catch {
    say('Ambient audio is unavailable in this browser.');
  } finally {
    sound.disabled = false;
  }
});
byId('journal-open').addEventListener('click', openJournal);
byId('archive-link').addEventListener('click', openJournal);
byId('close').addEventListener('click', () => journal.close());
journal.addEventListener('click', (e) => {
  if (e.target === journal) journal.close();
});
window.addEventListener('storage', (e) => {
  if (e.key === storageKey || e.key === null) {
    records = readJournal();
    updateRecords();
  }
});
document.addEventListener('visibilitychange', () => {
  soundscape.visibility();
  if (document.hidden) setPlaying(false);
});
