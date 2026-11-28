import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { answerQuestion } from './engine.mjs';
import { server } from './server.mjs';

test('ranks Motion Workbench first and returns supporting matches', () => {
  const result = answerQuestion('Tell me about CSS motion');
  assert.equal(result.citations[0].id, 'motion');
  assert.ok(result.citations[0].matches.includes('css'));
});

test('lists all projects on request and declines unsupported employment details', () => {
  assert.equal(answerQuestion('Show me your projects').citations.length, 3);
  for (const question of ['Which employer did she work for?', 'What is the weather?']) {
    assert.equal(answerQuestion(question).citations.length, 0);
  }
});

async function request(url, method = 'GET', body = '') {
  const incoming = Object.assign(Readable.from(body ? [body] : []), { url, method });
  let status;
  const outgoing = { writeHead(code) { status = code; }, end(value) { this.body = String(value); } };
  await server.listeners('request')[0](incoming, outgoing);
  return { status, body: outgoing.body };
}

test('HTTP handler serves the UI and returns the same answer as the engine', async () => {
  const html = await request('/');
  assert.equal(html.status, 200);
  assert.match(html.body, /Portfolio assistant/);
  const question = 'How does the chatbot API work?';
  const result = await request('/api/ask', 'POST', JSON.stringify({ question }));
  assert.equal(result.status, 200);
  assert.deepEqual(JSON.parse(result.body), answerQuestion(question));
  assert.equal((await request('/api/ask', 'POST', '{}')).status, 400);
});
