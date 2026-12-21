const pad = (value: number): string => String(value).padStart(2, '0');

// The user's own calendar day as YYYY-MM-DD. Not `toISOString`, which is the UTC day: a check-in
// saved on a Sunday evening west of Greenwich would otherwise land on Monday and miss the week.
export const localDate = (now: Date = new Date()): string =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Whole days from one YYYY-MM-DD to another, read as UTC midnights so a daylight-saving change
// between them cannot make a day 23 or 25 hours long.
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MS_PER_DAY);

export const formatDate = (date: string): string =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
