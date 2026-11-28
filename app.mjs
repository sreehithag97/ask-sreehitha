import { answerQuestion } from './engine.mjs?v=20261128e';

const messages = document.querySelector('#messages');
const evidence = document.querySelector('#evidence-content');
const input = document.querySelector('#question');
const send = document.querySelector('#send');
const prompts = [...document.querySelectorAll('.prompts button')];
let apiAvailable = false;
let generation = 0;

fetch(new URL('./api/health', location.href))
  .then(response => response.ok ? response.json() : null)
  .then(status => {
    apiAvailable = status?.status === 'ok';
    if (apiAvailable) document.querySelector('#runtime').textContent = 'Node.js API connected';
  }).catch(() => {});

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function showEvidence(result) {
  evidence.replaceChildren();
  if (!result?.citations.length) {
    evidence.append(element('p', result ? 'No matching portfolio sources.' : 'Ask a question to see which portfolio sources supported the answer.', 'quiet'));
    return;
  }
  for (const citation of result.citations) {
    const card = element('div', '', 'source');
    const details = element('details');
    const title = element('summary', citation.title);
    details.append(title, element('p', citation.excerpt));
    card.append(element('span', citation.label, 'source-label'), details,
      element('small', 'Matched ' + citation.matches.join(', ')));
    evidence.append(card);
  }
}

function appendMessage(role, text, result) {
  const message = element('article', '', 'turn ' + role.toLowerCase());
  message.append(element('strong', role), element('p', text));
  if (result?.citations.length) {
    const sources = element('button', 'Show sources (' + result.citations.length + ')', 'show-sources');
    sources.type = 'button';
    sources.addEventListener('click', () => {
      showEvidence(result);
      const firstSource = evidence.querySelector('summary');
      firstSource?.focus();
    });
    message.append(sources);
  }
  messages.append(message);
  messages.scrollTop = messages.scrollHeight;
}

function setBusy(busy) {
  send.disabled = busy;
  prompts.forEach(button => { button.disabled = busy; });
}

function reset() {
  generation++;
  setBusy(false);
  messages.replaceChildren();
  appendMessage('Assistant', 'Hi! Ask about Sreehitha’s work experience, current role, technical skills, projects, or how to contact her.');
  showEvidence();
}

async function ask(question) {
  if (!question || send.disabled) return;
  const current = ++generation;
  appendMessage('You', question);
  input.value = '';
  setBusy(true);
  let result;
  try {
    if (apiAvailable) {
      const response = await fetch('./api/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question })
      });
      if (!response.ok) throw new Error('API request failed');
      result = await response.json();
    } else {
      result = answerQuestion(question);
    }
  } catch {
    result = answerQuestion(question);
    apiAvailable = false;
    document.querySelector('#runtime').textContent = 'Browser preview';
  }
  if (current !== generation) return;
  appendMessage('Assistant', result.answer, result);
  showEvidence(result);
  setBusy(false);
}

document.querySelector('#chat-form').addEventListener('submit', event => {
  event.preventDefault();
  ask(input.value.trim());
});
document.querySelector('#reset').addEventListener('click', () => { reset(); input.focus(); });
for (const button of prompts) button.addEventListener('click', () => { ask(button.textContent); });
reset();
