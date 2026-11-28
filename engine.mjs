import { sources } from './knowledge.mjs?v=20261128d';

const words = text => (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
  .filter(word => word.length > 2);
const privateFields = /\b(salary|visa|certifications?|lives|home address|street address|phone number|telephone|mobile number|personal address)\b/i;

export function answerQuestion(question) {
  const tokens = [...new Set(words(question))];
  const ranked = sources.map(source => {
    const title = new Set(words(source.title));
    const terms = new Set(words(source.terms));
    const matches = tokens.filter(token => title.has(token) || terms.has(token));
    return { source, matches, score: matches.reduce((score, token) => score + (title.has(token) ? 3 : 1), 0) };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score);

  const asksForProjects = /\bprojects\b/i.test(question);
  const direct = [
    [/\b(e-?mail|contact|reach)\b/i, 'contact'],
    [/\b(oakland|occ|ellucian|ethos)\b|\bcurrent(?:ly)? (?:work|job|role|employ)|\bwhere .* work now\b/i, 'oakland'],
    [/\b(uwm|united wholesale mortgage|fee template)\b/i, 'uwm'],
    [/\b(cvs|healthcare)\b/i, 'cvs'],
    [/\b(equifax)\b/i, 'equifax'],
    [/\b(infosys|northwestern mutual)\b/i, 'infosys'],
    [/\b(amazon|alexa)\b/i, 'amazon'],
    [/\b(education|degree|graduate|studied|university)\b/i, 'education'],
    [/\b(skills|tech stack|technologies)\b/i, 'skills'],
    [/\b(experience|employers?|career history|work history|worked)\b/i, 'experience'],
  ].find(([pattern]) => pattern.test(question));
  const fromId = id => ranked.find(item => item.source.id === id) ??
    { source: sources.find(source => source.id === id), matches: tokens, score: 1 };
  const selected = privateFields.test(question) ? [] : direct ? [fromId(direct[1])] : asksForProjects
    ? ['motion', 'triage', 'architecture'].map(fromId)
    : ranked.filter(item => item.score >= ranked[0].score - 1).slice(0, 2);
  return {
    answer: selected.length ? selected.map(item => item.source.text).join('\n\n')
      : 'I don’t have enough information in this portfolio to answer that. You can ask about Sreehitha’s projects, how the assistant works, or where to contact her.',
    citations: selected.map(({ source, matches, score }) => ({
      id: source.id, title: source.title, href: source.href, label: source.label, excerpt: source.text, matches, score
    })),
    tokens,
  };
}
