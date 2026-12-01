import assert from 'node:assert/strict';
import test from 'node:test';

test('live reminders submit an approved template with the expected parameters', async (t) => {
  const config = {
    META_WABA_ACCESS_TOKEN: 'test-token',
    META_WABA_PHONE_NUMBER_ID: '1234',
    META_GRAPH_VERSION: 'v27.0',
    META_TEMPLATE_UPCOMING: 'before_expiry_test',
    META_TEMPLATE_EXPIRED: 'after_expiry_test',
    META_TEMPLATE_LANGUAGE: 'en',
  };
  for (const [key, value] of Object.entries(config)) process.env[key] = value;
  const { sendTemplate, whatsappReady } = await import('../src/whatsapp.mjs');
  assert.ok(whatsappReady);
  const provider = t.mock.method(globalThis, 'fetch', async () =>
    new Response(JSON.stringify({ messages: [{ id: 'fixture-message' }] })));
  const member = { name: 'Sample Member', phone: '+12025550101', ends: '2026-12-31' };
  assert.deepEqual(await sendTemplate(member, 'expired'), { status: 'Accepted', providerId: 'fixture-message' });
  const [url, options] = provider.mock.calls[0].arguments;
  assert.equal(url, 'https://graph.facebook.com/v27.0/1234/messages');
  const message = JSON.parse(options.body);
  assert.equal(message.to, '12025550101');
  assert.equal(message.type, 'template');
  assert.equal(message.template.name, 'after_expiry_test');
  assert.deepEqual(message.template.components[0].parameters, [
    { type: 'text', text: 'Sample' },
    { type: 'text', text: '31 Dec 2026' },
  ]);
  provider.mock.mockImplementation(async () => new Response('', { status: 500 }));
  assert.deepEqual(await sendTemplate(member, 'expired'), { status: 'Review required', detail: 'Meta HTTP 500' });
});
