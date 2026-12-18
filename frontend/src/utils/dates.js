const TZ = 'Asia/Dhaka';

const displayFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const partsFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const getParts = (fmt, date) =>
  Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));

function toDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Dhaka wall-clock reading of an instant, expressed as UTC milliseconds.
function wallClockMs(date) {
  const p = getParts(partsFmt, date);
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
}

// "09 Nov 2026, 11:59 PM"
export function formatDate(iso) {
  const d = toDate(iso);
  if (!d) return '—';
  const p = getParts(displayFmt, d);
  return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} ${p.dayPeriod.toUpperCase()}`;
}

export function countdownText(iso, now = Date.now()) {
  const d = toDate(iso);
  if (!d) return '';
  const diff = d.getTime() - now;
  if (diff <= 0) return 'Deadline passed';
  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  return `${days}d ${hours}h ${minutes}m left`;
}

// UTC ISO string -> "YYYY-MM-DDTHH:mm" in Asia/Dhaka (for datetime-local inputs)
export function toLocalInputValue(iso) {
  const d = toDate(iso);
  if (!d) return '';
  const p = getParts(partsFmt, d);
  const hour = String(+p.hour % 24).padStart(2, '0');
  return `${p.year}-${p.month}-${p.day}T${hour}:${p.minute}`;
}

// "YYYY-MM-DDTHH:mm" (Asia/Dhaka) -> UTC ISO string
export function fromLocalInputValue(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value ?? '');
  if (!m) return '';
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const offset = wallClockMs(new Date(wall)) - wall;
  return new Date(wall - offset).toISOString();
}
