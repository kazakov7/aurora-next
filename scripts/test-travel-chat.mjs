import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../libs/components/ai/travelChat.client.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
const input = { message: 'Salom', history: [], locale: 'uz' };
const frame = event => `data: ${JSON.stringify(event)}\n\n`;

function client(fetch, { storage = new Map(), timeoutMs = 1000 } = {}) {
  const exports = {};
  const context = vm.createContext({
    exports, fetch, AbortController, TextDecoder, TextEncoder,
    setTimeout: (callback, ms) => setTimeout(callback, ms === 75000 ? timeoutMs : ms), clearTimeout,
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    require: name => {
      if (name === '../../auth') return { getJwtToken: () => null };
      if (name === '../../config') return { REACT_APP_API_URL: 'http://backend.test' };
      throw new Error(`Unexpected runtime dependency: ${name}`);
    },
  });
  vm.runInContext(compiled, context);
  return exports;
}

test('decodes UTF-8 across arbitrary network chunks and reports progress', async () => {
  const data = new TextEncoder().encode(frame({ type: 'status', phase: 'searching' }) + frame({ type: 'delta', text: '서울' }) + frame({ type: 'done', message: '서울' }));
  const api = client(async () => new Response(new ReadableStream({ start(controller) {
    for (let offset = 0; offset < data.length; offset += 7) controller.enqueue(data.slice(offset, offset + 7));
    controller.close();
  } })));
  const phases = [], deltas = [];
  const reply = await api.streamMessage(input, new AbortController().signal, text => deltas.push(text), phase => phases.push(phase));
  assert.equal(reply.message, '서울');
  assert.deepEqual(deltas, ['서울']);
  assert.deepEqual(phases, ['searching']);
});

test('accepts a complete final event at EOF without a trailing separator', async () => {
  const api = client(async () => new Response('data: {"type":"done","message":"Finished"}'));
  assert.equal((await api.streamMessage(input, new AbortController().signal, () => {})).message, 'Finished');
});

test('returns immediately on done even if the server leaves the connection open', async () => {
  let cancelled = false;
  const api = client(async () => new Response(new ReadableStream({
    start(controller) { controller.enqueue(new TextEncoder().encode(frame({ type: 'done', message: 'Finished' }))); },
    cancel() { cancelled = true; },
  })), { timeoutMs: 50 });
  assert.equal((await api.streamMessage(input, new AbortController().signal, () => {})).message, 'Finished');
  assert.equal(cancelled, true);
});

test('honors Retry-After when a 429 response has no reset timestamp', async () => {
  const api = client(async () => Response.json({ code: 'AI_LIMIT' }, { status: 429, headers: { 'Retry-After': '30' } }));
  await assert.rejects(api.streamMessage(input, new AbortController().signal, () => {}), failure =>
    failure instanceof api.ChatLimitError && failure.resetAt > Date.now() + 29000 && failure.resetAt <= Date.now() + 30000);
});

test('preserves emitted deltas and reports the safe server error code', async () => {
  const api = client(async () => new Response(frame({ type: 'delta', text: 'Partial reply' }) + frame({ type: 'error', code: 'AI_CATALOG_UNAVAILABLE' })));
  let partial = '';
  await assert.rejects(api.streamMessage(input, new AbortController().signal, text => { partial += text; }), failure => failure.code === 'AI_CATALOG_UNAVAILABLE');
  assert.equal(partial, 'Partial reply');
});

test('reports malformed or truncated streams as interrupted', async () => {
  const api = client(async () => new Response('data: {'));
  await assert.rejects(api.streamMessage(input, new AbortController().signal, () => {}), failure => failure.code === 'AI_INTERRUPTED');
});

test('bounds stalled requests with a timeout', async () => {
  const api = client((_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true })), { timeoutMs: 10 });
  await assert.rejects(api.streamMessage(input, new AbortController().signal, () => {}), failure => failure.code === 'AI_TIMEOUT');
});

test('keeps a user stop distinct from a network timeout', async () => {
  const api = client((_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true })));
  const controller = new AbortController();
  const pending = api.streamMessage(input, controller.signal, () => {});
  controller.abort('user-stop');
  try { await pending; assert.fail('The request should stop'); } catch (failure) { assert.equal(failure, 'user-stop'); }
});

test('excludes interrupted turns from model context while keeping them in saved history', () => {
  const messages = [{ role: 'user', text: 'First question' }, { role: 'assistant', text: 'Partial answer', interrupted: true }, { role: 'user', text: 'Next question' }, { role: 'assistant', text: 'Complete answer' }];
  const api = client(undefined, { storage: new Map([['aurora.travelChat', JSON.stringify(messages)]]) });
  const saved = api.readChatHistory();
  assert.equal(saved.length, 4);
  assert.equal(saved[1].interrupted, true);
  assert.equal(JSON.stringify(api.completedChatHistory(saved)), JSON.stringify(messages.slice(2)));
});

test('rejects empty saved turns before they can break every API request', () => {
  const api = client(undefined, { storage: new Map([['aurora.travelChat', JSON.stringify([{ role: 'user', text: ' ' }, { role: 'assistant', text: 'Reply' }])]]) });
  assert.equal(api.readChatHistory().length, 0);
});

test('retains up to twenty complete exchanges and bounds UTF-8 request size', () => {
  const api = client(undefined);
  const messages = Array.from({ length: 25 }, (_, index) => [
    { role: 'user', text: `Question ${index}` }, { role: 'assistant', text: `Answer ${index}` },
  ]).flat();
  assert.equal(api.completedChatHistory(messages).length, 40);
  const long = messages.map(turn => ({ ...turn, text: turn.text + '서울'.repeat(1500) }));
  const history = api.completedChatHistory(long);
  assert.ok(history.length % 2 === 0);
  assert.ok(new TextEncoder().encode(JSON.stringify(history)).byteLength <= 48000);
  assert.ok(history.at(-1).text.startsWith('Answer 24'));
});

test('stores public search context and references while discarding arbitrary fields', async () => {
  let sent;
  const context = { searches: [{ kind: 'tour', country: 'Japan', maxPrice: 100, page: 2, accessToken: 'never-forward-this' }], references: [{ kind: 'tour', id: 'a'.repeat(24) }], secret: 'never-forward-this' };
  const api = client(async (_url, options) => {
    sent = JSON.parse(options.body);
    return new Response(frame({ type: 'done', message: 'Results', context }));
  });
  const reply = await api.streamMessage({ ...input, context }, new AbortController().signal, () => {});
  assert.equal(sent.context.searches[0].page, 2);
  assert.equal(sent.context.searches[0].maxPrice, 100);
  assert.equal(sent.context.references[0].id, 'a'.repeat(24));
  assert.equal(JSON.stringify(sent.context).includes('never-forward-this'), false);
  assert.equal(JSON.stringify(reply.context).includes('never-forward-this'), false);
  assert.equal(typeof sent.timeZone, 'string');
});

test('delivers real catalog cards before a narrative failure so the UI can retain them', async () => {
  const cards = [{ kind: 'hotel', id: 'a'.repeat(24), name: 'Catalog hotel', nightlyPrice: 200 }];
  const context = { searches: [{ kind: 'hotel', maxPrice: 300 }], references: [{ kind: 'hotel', id: 'a'.repeat(24) }] };
  const api = client(async () => new Response(frame({ type: 'catalog', cards, context }) + frame({ type: 'error', code: 'AI_TIMEOUT' })));
  let retrieved;
  await assert.rejects(api.streamMessage(input, new AbortController().signal, () => {}, undefined, catalog => { retrieved = catalog; }), failure => failure.code === 'AI_TIMEOUT');
  assert.equal(retrieved.cards[0].id, cards[0].id);
  assert.equal(retrieved.cards[0].nightlyPrice, 200);
  assert.equal(retrieved.context.searches[0].maxPrice, 300);
});

test('isolates conversation history across accounts and guests', () => {
  const storage = new Map();
  const api = client(undefined, { storage });
  const first = api.chatHistoryStorageKey('a'.repeat(24)), second = api.chatHistoryStorageKey('b'.repeat(24));
  storage.set(first, JSON.stringify([{ role: 'user', text: 'My trip' }, { role: 'assistant', text: 'Your plan' }]));
  assert.equal(api.readChatHistory(first).length, 2);
  assert.equal(api.readChatHistory(second).length, 0);
  assert.equal(api.readChatHistory(api.chatHistoryStorageKey()).length, 0);
  assert.notEqual(first, second);
});

test('distinguishes a busy model service from a generic connection failure', async () => {
  const api = client(async () => new Response(frame({ type: 'error', code: 'AI_BUSY' })));
  await assert.rejects(api.streamMessage(input, new AbortController().signal, () => {}), failure =>
    failure.code === 'AI_BUSY' && api.chatErrorMessage(failure) === 'travelChat.serviceBusy');
});
