import { Temporal } from '@js-temporal/polyfill';
import type { RepeatSpec, ReminderPreferences } from './automation';

export const localToday = (zone: string, now = new Date()) => Temporal.Instant.from(now.toISOString()).toZonedDateTimeISO(zone).toPlainDate().toString();
export function localInstant(day: string, time: string, zone: string): Date | null {
  try { return new Date(Temporal.PlainDate.from(day).toPlainDateTime(Temporal.PlainTime.from(time)).toZonedDateTime(zone, { disambiguation: 'reject' }).epochMilliseconds); } catch { return null; }
}
export function outsideQuiet(at: Date, zone: string, preferences: ReminderPreferences): Date | null {
  if (!preferences.quietEnabled) return at;
  const local = Temporal.Instant.from(at.toISOString()).toZonedDateTimeISO(zone);
  const clock = local.toPlainTime().toString().slice(0, 5);
  const { quietStart: start, quietEnd: end } = preferences;
  if (start < end ? clock < start || clock >= end : clock < start && clock >= end) return at;
  const day = local.toPlainDate().add({ days: start > end && clock >= start ? 1 : 0 });
  return localInstant(day.toString(), end, zone);
}
export function nextOccurrence(rule: RepeatSpec, after: string): string {
  const anchor = Temporal.PlainDate.from(rule.startOn), last = Temporal.PlainDate.from(after);
  if (Temporal.PlainDate.compare(anchor, last) > 0) return anchor.toString();
  const difference = rule.frequency === 'YEARLY' ? last.year - anchor.year : rule.frequency === 'MONTHLY' ? (last.year - anchor.year) * 12 + last.month - anchor.month : anchor.until(last).days;
  const unit = rule.frequency === 'WEEKLY' ? rule.interval * 7 : rule.interval;
  let n = Math.max(0, Math.floor(difference / unit));
  const occurrence = (index: number) => anchor.add(rule.frequency === 'YEARLY' ? { years: index * unit } : rule.frequency === 'MONTHLY' ? { months: index * unit } : { days: index * unit });
  while (Temporal.PlainDate.compare(occurrence(n), last) <= 0) n++;
  return occurrence(n).toString();
}
export const shiftDay = (day: string | null, from: string, to: string) => day ? Temporal.PlainDate.from(day).add({ days: Temporal.PlainDate.from(from).until(Temporal.PlainDate.from(to)).days }).toString() : null;
