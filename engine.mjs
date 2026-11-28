import { sources } from './knowledge.mjs';

const words = text => (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
  .filter(word => word.length > 2);
const privateFields = /salary|address|phone|employer|worked|company|companies|years|graduate|degree|visa|lives|certification/i;

export function answerQuestion(question) {
  const tokens = [...new Set(words(question))];
  const ranked = sources.map(source => {
    const title = new Set(words(source.title));
    const terms = new Set(words(source.terms));
    const matches = tokens.filter(token => title.has(token) || terms.has(token));
    return { source, matches, score: matches.reduce((score, token) => score + (title.has(token) ? 3 : 1), 0) };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score);

  const asksForProjects = /\bprojects\b/i.test(question);
  const selected = privateFields.test(question) ? [] : asksForProjects
    ? ['motion', 'triage', 'architecture'].map(id => ranked.find(item => item.source.id === id) ??
      { source: sources.find(source => source.id === id), matches: ['projects'], score: 1 })
    : ranked.filter(item => item.score >= ranked[0].score - 1).slice(0, 2);
  return {
    answer: selected.length ? selected.map(item => item.source.text).join('\n\n')
      : 'I don’t have enough information in this portfolio to answer that. You can ask about Sreehitha’s projects, how the assistant works, or where to contact her.',
    citations: selected.map(({ source, matches, score }) => ({
      id: source.id, title: source.title, href: source.href, label: source.label, matches, score
    })),
    tokens,
  };
}
