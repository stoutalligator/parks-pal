import { MONTH_ABBR } from './bloom';

const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
const RANGE = new RegExp(`${MONTH}(?:\\s*[-–]\\s*(?:(?:late|early|mid)[- ]*)?${MONTH})?`, 'g');

const monthNumber = (abbr: string) => MONTH_ABBR.findIndex((m) => m.toLowerCase() === abbr) + 1;

/** Months named by season text like "Apr-Nov" or "Year-round", or null when it names none. */
export function seasonMonths(text: string): number[] | null {
  const lower = text.toLowerCase();
  if (lower.startsWith('year-round')) return MONTH_ABBR.map((_, i) => i + 1);
  // Asides like "(rut Nov-Dec)" describe something else, not when it can be seen.
  const months = new Set<number>();
  for (const [, from, to] of lower.replace(/\([^)]*\)?/g, '').matchAll(RANGE)) {
    const end = monthNumber(to ?? from);
    for (let m = monthNumber(from); ; m = (m % 12) + 1) {
      months.add(m);
      if (m === end) break;
    }
  }
  return months.size ? [...months] : null;
}
