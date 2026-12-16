import { DHAKA_OFFSET_HOURS } from '../config/constants.js';

const OFFSET_MS = DHAKA_OFFSET_HOURS * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

// 'YYYY-MM-DD' -> Date at 00:00 Asia/Dhaka (as UTC instant)
export function startOfDhakaDay(dateString) {
  const [y, m, d] = dateString.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) - OFFSET_MS);
}

// Date -> 'YYYY-MM-DD' of the calendar day in Asia/Dhaka
export function dhakaDateKey(date) {
  return new Date(new Date(date).getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

// Date -> 'YYYY-MM-DD' of the Monday of that week in Asia/Dhaka
export function weekStartMonday(date) {
  const shifted = new Date(new Date(date).getTime() + OFFSET_MS);
  const back = (shifted.getUTCDay() + 6) % 7;
  return new Date(shifted.getTime() - back * DAY_MS).toISOString().slice(0, 10);
}