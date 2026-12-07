// Calendar and growth share one continuous clock. Whole numbers are the middle of each season.
export const wrap = (p: number) => ((p % 4) + 4) % 4;
export const clamp = (p: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, p));
export function smooth(lo: number, hi: number, value: number) {
  const t = clamp((value - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
}
const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export function tokyoPhase(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    month: 'numeric',
    day: 'numeric',
    timeZone: 'Asia/Tokyo',
  }).formatToParts(now);
  const m = Number(parts.find((p) => p.type === 'month')!.value) - 1,
    d = Number(parts.find((p) => p.type === 'day')!.value);
  return wrap((m + (d - 1) / days[m]! - 2) / 3 - 0.5);
}
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
export const calendarYear = (p: number) => Math.floor((p * 3 + 3.5 + 1e-9) / 12);
export function fieldDate(p: number, initialYear = 0) {
  const m = ((wrap(p) + 0.5) * 3 + 2 + 1e-9) % 12;
  const day = 1 + Math.floor((m % 1) * days[Math.floor(m)]! + 1e-8);
  return dateFormat.format(new Date(Date.UTC(2097 + calendarYear(p) - initialYear, Math.floor(m), day)));
}
export const seasonAt = (p: number) => Math.round(wrap(p)) % 4;
export function climate(p: number) {
  const phase = wrap(p),
    i = Math.floor(phase),
    j = (i + 1) % 4,
    t = smooth(0, 1, phase - i);
  const blend = (v: number[]) => v[i]! + (v[j]! - v[i]!) * t;
  const temperature = blend([13.5, 27.8, 10.2, -5.8]),
    wet = blend([0.25, 0.16, 0.88, 0.6]);
  const snow = 1 - smooth(-1, 3, temperature);
  return {
    temperature,
    humidity: blend([83, 86, 78, 71]),
    wind: blend([1.8, 2.1, 3.2, 4.6]),
    rain: wet * (1 - snow),
    snow: wet * snow,
    flies: blend([0, 1, 0, 0]),
    mist: blend([0.72, 0.05, 0.22, 0.36]),
  };
}
