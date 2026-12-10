// Checks the built homepage form → Postie wiring. Bundle names are hashed by the Astro build,
// so the entry script and its leads chunk are found from index.html. Postie is mocked.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const page = await readFile(new URL('index.html', root), 'utf8');
const entryPath = page.match(/src="\/(static\/motion\.astro[^"]+\.js)"/)[1];
const entry = await readFile(new URL(entryPath, root), 'utf8');
const chunk = entry.match(/from"\.\/(leads\.[^"]+\.js)"/)?.[1];
const { s: sendLead } = await import(new URL(`static/${chunk}`, root));

const lead = { form: 'Homepage — Pre-flight Audit', company: 'Example Club', email: 'ops@example.com', nickname: '' };

test('homepage form collects phone and imports the leads chunk', () => {
  assert.match(page, /name="phone"/);
  assert.match(entry, /phone:String/);
  assert.ok(chunk, 'entry script imports a leads chunk');
});

test('maps the form to Postie, including phone and honeypot', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('{"ok":true}'));
  await sendLead({ ...lead, phone: '0400 000 000', message: 'Please call', nickname: 'bot' });
  const [url, request] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://postie.duncanclaw.ai/submissions');
  assert.equal(request.method, 'POST');
  assert.equal(request.headers['Content-Type'], 'application/json');
  assert.match(request.headers['X-Api-Key'], /^[A-Za-z0-9_-]{32}$/);
  assert.deepEqual(JSON.parse(request.body), {
    name: 'Example Club', email: 'ops@example.com', nickname: 'bot',
    message: 'Form: Homepage — Pre-flight Audit\nCompany: Example Club\nPhone: 0400 000 000\n\nPlease call',
  });
});

test('rejects HTTP failures and application failures', async (t) => {
  t.mock.method(console, 'error', () => {});
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 401 }));
  await assert.rejects(sendLead(lead), /not delivered/);
  fetch.mock.mockImplementation(async () => new Response('{"ok":false}'));
  await assert.rejects(sendLead(lead), /not delivered/);
});
