/**
 * Date rules for deadlines and due dates: never in the past, and never
 * absurdly far ahead (a mistyped year like 20027).
 */

function iso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return iso(new Date());
}

export function latestISO(years = 5) {
  const d = new Date();
  d.setFullYear(d.getFullYear() + years);
  return iso(d);
}

/** '' when the date is fine (or empty), otherwise a sentence to show. */
export function futureDateProblem(value, label = 'Date') {
  if (!value) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${label} is not a valid date.`;
  if (value < todayISO()) return `${label} cannot be in the past.`;
  if (value > latestISO()) return `${label} must be within the next 5 years.`;
  return '';
}
