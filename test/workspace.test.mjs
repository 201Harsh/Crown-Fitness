import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readdir, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { dateAfter, membershipPeriod, plans } from '../src/rules.mjs';

async function fixture(t, options = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'crown-test-'));
  const processHandle = spawn(process.execPath, ['server.mjs'], {
    env: {
      ...process.env, HOST: '127.0.0.1', PORT: '0',
      CROWN_DB_PATH: join(directory, 'db.sqlite'),
      CROWN_MODE: 'demo', CROWN_PUBLIC_ORIGIN: '', ...options,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const exit = once(processHandle, 'exit');
  t.after(async () => {
    processHandle.kill();
    await exit;
    for (const file of await readdir(directory)) await unlink(join(directory, file));
    await rmdir(directory);
  });
  let output = '';
  processHandle.stderr.on('data', (chunk) => { output += chunk; });
  const ready = once(processHandle.stdout, 'data').then(([chunk]) => String(chunk).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]);
  const url = await Promise.race([ready, exit.then(() => { throw new Error(output || 'The test server exited.'); })]);
  assert.ok(url, 'test server startup URL');
  return url;
}

async function api(url, path, { cookie, input, authorization } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (authorization) headers.Authorization = authorization;
  if (input) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${url}${path}`, {
    method: input ? 'POST' : 'GET', headers, body: input ? JSON.stringify(input) : undefined,
  });
  return {
    code: response.status,
    cookie: response.headers.get('set-cookie')?.split(';')[0],
    data: await response.json(),
  };
}

test('an early renewal preserves the full current membership, including the last day', () => {
  const month = plans[0];
  assert.deepEqual(membershipPeriod('2026-12-31', month, '2026-12-31'), {
    starts: '2027-01-01', ends: '2027-01-30',
  });
  assert.deepEqual(membershipPeriod('2026-03-01', month, '2026-03-02'), {
    starts: '2026-03-02', ends: '2026-03-31',
  });
});

test('demo enquiries stay isolated and reminder runs are idempotent', { timeout: 15000 }, async (t) => {
  const url = await fixture(t);
  const saved = await api(url, '/api/enquiry', {
    input: { name: 'Sample Visitor', phone: '+12025550101', interest: 'annual', contact: true },
  });
  assert.equal(saved.code, 201);
  const cookie = saved.cookie;
  assert.ok(cookie);
  const state = (await api(url, '/api/staff/state', { cookie })).data;
  assert.ok(state.leads.some((item) => item.name === 'Sample Visitor' && item.interest === '12 Months'));
  const second = await api(url, '/api/staff/state');
  assert.ok(!second.data.leads.some((item) => item.name === 'Sample Visitor'));

  const due = state.members.find((item) => item.status === 'Expired' && item.consent);
  const input = { action: 'renew', id: due.id, previousEnd: due.ends, plan: 'monthly', method: 'UPI' };
  assert.equal((await api(url, '/api/staff/action', { cookie, input })).code, 200);
  assert.equal((await api(url, '/api/staff/action', { cookie, input })).code, 409);
  const updated = (await api(url, '/api/staff/state', { cookie })).data;
  assert.equal(updated.members.find((item) => item.id === due.id).ends, dateAfter(updated.day, 29));
  assert.ok(!updated.queue.some((item) => item.id === due.id));
  assert.equal(updated.payments.filter((item) => item.memberId === due.id).length, 2);

  const run = { cookie, input: { action: 'run-automations' } };
  assert.equal((await api(url, '/api/staff/action', run)).code, 200);
  assert.equal((await api(url, '/api/staff/action', run)).data.notice, 'No new reminders were due.');
  const completed = (await api(url, '/api/staff/state', { cookie })).data;
  assert.ok(completed.messages.length > 0);
  assert.ok(completed.messages.every((item) => item.status === 'Simulated'));
  assert.equal(new Set(completed.messages.map((item) => item.key)).size, completed.messages.length);
});

test('live mode protects client data and keeps messaging disabled without credentials', { timeout: 15000 }, async (t) => {
  const username = 'fixture';
  const password = 'local-test-fixture-only';
  const url = await fixture(t, {
    CROWN_MODE: 'live', CROWN_PUBLIC_ORIGIN: 'https://crown.example',
    CROWN_STAFF_USER: username, CROWN_STAFF_PASSWORD: password,
    META_WABA_ACCESS_TOKEN: '',
  });
  assert.equal((await api(url, '/api/staff/state')).code, 401);
  const authorization = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
  const workspace = await api(url, '/api/staff/state', { authorization });
  assert.equal(workspace.code, 200);
  assert.equal(workspace.data.demo, false);
  assert.equal(workspace.data.members.length, 0);
  assert.equal(workspace.data.whatsappReady, false);
  const enable = { authorization, input: { action: 'toggle-automation', enabled: true } };
  assert.equal((await api(url, '/api/staff/action', enable)).code, 409);
});
