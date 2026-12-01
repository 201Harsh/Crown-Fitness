/**
 * Adapted from Fitness360's membership service, attendance rules and renewal
 * draft builder under Apache-2.0. Crown Fitness uses inclusive end dates.
 */
import { addDaysIST, daysFromTodayIST, todayIST } from './date-utils.ts';

export const plans = Object.freeze([
  { id: 'monthly', name: '1 Month', price: 3599, days: 30 },
  { id: 'quarterly', name: '3 Months', price: 8599, days: 90 },
  { id: 'halfyear', name: '6 Months', price: 11499, days: 180 },
  { id: 'annual', name: '12 Months', price: 19999, days: 365 },
]);

export const maxCheckIns = 2;
export const today = () => todayIST().toISOString().slice(0, 10);
export const dateAfter = (date, days) => addDaysIST(date, days).toISOString().slice(0, 10);
export const dateLabel = (date) => new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeZone: 'UTC',
}).format(new Date(date));

export function membershipPeriod(currentEnd, plan, day = today()) {
  const starts = currentEnd && currentEnd >= day ? dateAfter(currentEnd, 1) : day;
  return { starts, ends: dateAfter(starts, plan.days - 1) };
}

export function statusFor(ends) {
  const days = daysFromTodayIST(ends);
  if (days < 0) return 'Expired';
  if (days <= 7) return 'Expiring';
  return 'Active';
}

export function reminderStage(ends) {
  const days = daysFromTodayIST(ends);
  if (days >= 0 && days <= 3) return 'upcoming';
  if (days < 0 && days >= -14) return 'expired';
  return null;
}

export function reminderText(member, stage) {
  const firstName = member.name.split(/\s+/)[0];
  const when = stage === 'expired' ? 'ended on' : 'ends on';
  return `Hi ${firstName}, your Crown Fitness membership ${when} ${dateLabel(member.ends)}. Reply here to renew or ask our team about your plan. See you at Crown Fitness!`;
}
