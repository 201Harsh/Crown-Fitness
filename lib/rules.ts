/**
 * Adapted from Fitness360's membership service, attendance rules and renewal
 * draft builder under Apache-2.0. Crown Fitness uses inclusive end dates.
 */
import { addDaysIST, daysFromTodayIST, todayIST } from './date-utils.ts';

export type PlanId = 'monthly' | 'quarterly' | 'halfyear' | 'annual';
export type Plan = { id: PlanId; name: string; price: number; days: number; months: number };
export type MemberStatus = 'Active' | 'Expiring' | 'Expired';
export type ReminderStage = 'upcoming' | 'expired';

export const plans: readonly Plan[] = Object.freeze([
  { id: 'monthly', name: '1 month', price: 3599, days: 30, months: 1 },
  { id: 'quarterly', name: '3 months', price: 8599, days: 90, months: 3 },
  { id: 'halfyear', name: '6 months', price: 11499, days: 180, months: 6 },
  { id: 'annual', name: '12 months', price: 19999, days: 365, months: 12 },
]);

export const maxCheckIns = 2;

export function planFor(id: string): Plan {
  const plan = plans.find((option) => option.id === id);
  if (!plan) throw new Error('Choose a membership plan.');
  return plan;
}

/** Monthly cost of a plan, rounded to the rupee. */
export const perMonth = (plan: Plan) => Math.round(plan.price / plan.months);

/** Saving against paying the 1-month price every month, as a whole percentage. */
export function saving(plan: Plan) {
  const monthly = plans[0].price * plan.months;
  return Math.round((1 - plan.price / monthly) * 100);
}

export const today = () => todayIST().toISOString().slice(0, 10);
export const dateAfter = (date: string, days: number) => addDaysIST(date, days).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export function dateLabel(date: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }) {
  return new Intl.DateTimeFormat('en-IN', { ...options, timeZone: 'UTC' }).format(new Date(date));
}

export function money(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
}

/** A renewal starts the day after the current membership ends, or today if it has lapsed. */
export function membershipPeriod(currentEnd: string | undefined, plan: Plan, day = today()) {
  const starts = currentEnd && currentEnd >= day ? dateAfter(currentEnd, 1) : day;
  return { starts, ends: dateAfter(starts, plan.days - 1) };
}

export function statusFor(ends: string, day?: string): MemberStatus {
  const days = day ? daysBetween(day, ends) : daysFromTodayIST(ends);
  if (days < 0) return 'Expired';
  if (days <= 7) return 'Expiring';
  return 'Active';
}

export function reminderStage(ends: string, day?: string): ReminderStage | null {
  const days = day ? daysBetween(day, ends) : daysFromTodayIST(ends);
  if (days >= 0 && days <= 3) return 'upcoming';
  if (days < 0 && days >= -14) return 'expired';
  return null;
}

export function reminderText(member: { name: string; ends: string }, stage: ReminderStage) {
  const firstName = member.name.split(/\s+/)[0];
  const when = stage === 'expired' ? 'ended on' : 'ends on';
  return `Hi ${firstName}, your Crown Fitness membership ${when} ${dateLabel(member.ends)}. Reply here to renew or ask our team about your plan. See you at Crown Fitness!`;
}

/** Accepts a 10-digit Indian mobile or an international number with a country code. */
export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/[\s().-]/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  if (/^\+91[6-9]\d{9}$/.test(digits)) return digits;
  if (/^\+[1-9]\d{9,14}$/.test(digits)) return digits;
  return null;
}
