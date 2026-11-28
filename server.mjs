import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { answerQuestion } from './engine.mjs';

const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/styles.css', ['styles.css', 'text/css']],
  ...['app.mjs', 'engine.mjs', 'knowledge.mjs'].map(name => ['/' + name, [name, 'text/javascript']]),
]);

function json(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(value));
}

export const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (path === '/api/health' && request.method === 'GET') return json(response, 200, { status: 'ok' });
  if (path === '/api/ask') {
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      return json(response, 405, { error: 'Use POST.' });
    }
    try {
      let data = '';
      request.setEncoding('utf8');
      for await (const chunk of request) {
        data += chunk;
        if (Buffer.byteLength(data) > 4096) return json(response, 413, { error: 'Request body is too large.' });
      }
      const question = JSON.parse(data)?.question;
      if (typeof question !== 'string' || !question.trim() || question.length > 300) {
        return json(response, 400, { error: 'Enter a question between 1 and 300 characters.' });
      }
      return json(response, 200, answerQuestion(question));
    } catch {
      return json(response, 400, { error: 'Send a JSON object with a question string.' });
    }
  }
  const file = files.get(path);
  if (request.method !== 'GET' || !file) return json(response, 404, { error: 'Not found.' });
  try {
    const content = await readFile(new URL(file[0], import.meta.url));
    response.writeHead(200, { 'Content-Type': file[1] + '; charset=utf-8' });
    response.end(content);
  } catch {
    json(response, 500, { error: 'Could not load this page.' });
  }
});

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  server.listen(Number(process.env.PORT ?? 3000), () => console.log('Ask Sreehitha is listening on port', server.address().port));
}
