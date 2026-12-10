import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { sendLead } from '../static/postie-leads-v1.js';

const lead = { company: 'Example Club', email: 'ops@example.com', nickname: '' };

test('live entry point imports the Postie adapter', async () => {
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /src="\/static\/motion-postie-v1\.js"/);
  const entry = await readFile(new URL('../static/motion-postie-v1.js', import.meta.url), 'utf8');
  assert.match(page, /name="phone"/);
  assert.match(entry, /phone:String/);
  assert.match(entry, /from"\.\/postie-leads-v1\.js"/);
});

test('maps the form to Postie, preserving message and honeypot or filling the default', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('{"ok":true}'));
  await sendLead({ ...lead, message: '  ' });
  await sendLead({ ...lead, phone: ' 0400 000 000 ', message: ' Please call ', nickname: 'bot' });
  const [url, request] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://postie.duncanclaw.ai/submissions');
  assert.equal(request.method, 'POST');
  assert.equal(request.headers['Content-Type'], 'application/json');
  assert.match(request.headers['X-Api-Key'], /^[A-Za-z0-9_-]{32}$/);
  assert.deepEqual(JSON.parse(request.body), {
    name: lead.company, email: lead.email, message: 'Pre-flight Audit enquiry', nickname: '',
  });
  assert.deepEqual(JSON.parse(fetch.mock.calls[1].arguments[1].body), {
    name: lead.company, email: lead.email, message: 'Phone: 0400 000 000\n\nPlease call', nickname: 'bot',
  });
});

test('rejects HTTP failures and application failures', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 401 }));
  await assert.rejects(sendLead(lead), /did not accept/);
  fetch.mock.mockImplementation(async () => new Response('{"ok":false}'));
  await assert.rejects(sendLead(lead), /did not accept/);
});
