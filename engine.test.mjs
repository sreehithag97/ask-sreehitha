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
  for (const question of ['What is her phone number?', 'What is the weather?']) {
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

test('answers recruiter questions from public portfolio records', () => {
  for (const [question, id, expected] of [
    ['What is your email address?', 'contact', 'sreehithag97@gmail.com'],
    ['Where do you work now?', 'oakland', 'September 28, 2026'],
    ['Tell me about Ellucian', 'oakland', 'Senior Software Developer'],
    ['When did you start at CVS?', 'cvs', 'April 2026'],
    ['When did you leave UWM?', 'uwm', 'March 2025'],
    ['What is your experience?', 'experience', 'Equifax'],
    ['Where did you graduate?', 'education', 'University of Memphis'],
  ]) {
    const result = answerQuestion(question);
    assert.equal(result.citations[0].id, id);
    assert.ok(result.answer.includes(expected));
  }
});

test('provides employer-specific responsibilities and tools', () => {
  for (const [question, expected] of [
    ['Tell me about your UWM work', ['Fee Template', 'Entity Framework Core', 'Azure DevOps']],
    ['What did you do at CVS?', ['DatoCMS', 'GrowthBook', 'Power BI']],
    ['What was your role at Equifax?', ['October 2022', 'ASP.NET Core', 'SQL Server']],
    ['What did you do at Infosys?', ['Northwestern Mutual', 'Azure DevOps']],
    ['Tell me about Amazon', ['Alexa Data Associate', 'Power BI']],
  ]) {
    const { answer } = answerQuestion(question);
    for (const phrase of expected) assert.ok(answer.includes(phrase), phrase);
  }
});

test('explains Oakland integrations, extensions and SaaS work', () => {
  const {answer} = answerQuestion('What did you do with Ethos?');
  for (const term of ['Ethos integrations', 'Ellucian extensions', 'SaaS migration', 'React']) assert.ok(answer.includes(term));
});

test('includes evidence excerpts with each citation', () => {
  const result = answerQuestion('Tell me about UWM');
  assert.match(result.citations[0].excerpt, /Fee Template/);
  assert.ok(result.answer.includes(result.citations[0].excerpt));
});
