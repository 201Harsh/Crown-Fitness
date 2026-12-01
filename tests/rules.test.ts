import assert from 'node:assert/strict';
import test from 'node:test';
import { membershipPeriod, normalisePhone, perMonth, planFor, plans, reminderStage, saving, statusFor } from '../lib/rules.ts';

test('an early renewal keeps the whole current membership, including its last day', () => {
  const month = plans[0];
  assert.deepEqual(membershipPeriod('2026-12-31', month, '2026-12-31'), { starts: '2027-01-01', ends: '2027-01-30' });
  assert.deepEqual(membershipPeriod('2026-03-01', month, '2026-03-02'), { starts: '2026-03-02', ends: '2026-03-31' });
});

test('status and reminder stage follow the end date', () => {
  const day = '2026-12-01';
  assert.equal(statusFor('2026-12-20', day), 'Active');
  assert.equal(statusFor('2026-12-08', day), 'Expiring');
  assert.equal(statusFor('2026-11-30', day), 'Expired');
  assert.equal(reminderStage('2026-12-04', day), 'upcoming');
  assert.equal(reminderStage('2026-12-05', day), null);
  assert.equal(reminderStage('2026-11-17', day), 'expired');
  assert.equal(reminderStage('2026-11-16', day), null);
});

test('plan maths on the website matches the price list', () => {
  assert.deepEqual(plans.map(perMonth), [3599, 2866, 1917, 1667]);
  assert.deepEqual(plans.map(saving), [0, 20, 47, 54]);
  assert.throws(() => planFor('weekly'));
});

test('phone numbers are normalised and bad ones rejected', () => {
  assert.equal(normalisePhone('98253 62580'), '+919825362580');
  assert.equal(normalisePhone('+1 202 555 0101'), '+12025550101');
  assert.equal(normalisePhone('12345'), null);
});
