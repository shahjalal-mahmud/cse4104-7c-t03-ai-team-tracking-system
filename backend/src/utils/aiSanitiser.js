// Pure functions: no env or db imports.
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const URL_REGEX = /(?:https?:\/\/|www\.)\S+/gi;
const EMAIL_REGEX = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
const FILE_EXTENSION = /\.(js|jsx|ts|tsx|py|java|php|css|html|json|md|sql|yml|yaml|env)$/i;
// trailing punctuation and line numbers, e.g. "app.js:12,"
const TRAILING = /(?::\d+|[.,;:!?)\]}>'"`*])+$/;

export function buildIdentities(members, labels, teamName) {
  const identities = [{ find: teamName, replace: '[team]' }];
  for (const m of members) {
    const replace = labels.get(m.user_id);
    for (const find of [m.full_name, m.github_username, m.email]) identities.push({ find, replace });
    for (const part of String(m.full_name ?? '').split(/[^\p{L}\p{M}]+/u)) {
      if (part.length >= 3) identities.push({ find: part, replace, wholeWord: true });
    }
  }
  return identities.filter((i) => i.find);
}

// One pass, longest first, so an inserted label is never replaced again.
export function replaceIdentities(text, identities) {
  const sorted = [...identities].sort((a, b) => b.find.length - a.find.length);
  if (!sorted.length) return String(text ?? '');
  const source = sorted
    .map(({ find, wholeWord }) => {
      const body = escapeRegex(find);
      return wholeWord ? `((?<![\\p{L}\\p{M}\\p{N}])${body}(?![\\p{L}\\p{M}\\p{N}]))` : `(${body})`;
    })
    .join('|');
  return String(text ?? '').replace(new RegExp(source, 'giu'), (...args) => {
    const index = args.slice(1, sorted.length + 1).findIndex((group) => group !== undefined);
    return sorted[index].replace;
  });
}

export function sanitise(text, identities, { max, firstLine = false }) {
  let out = replaceIdentities(text, identities);
  if (firstLine) out = out.split(/\r?\n/)[0];
  out = out.replace(URL_REGEX, '[removed]').replace(EMAIL_REGEX, '[removed]');
  out = out
    .split(/(\s+)/)
    .map((token) => {
      const bare = token.replace(TRAILING, '');
      return /[/\\]/.test(bare) || FILE_EXTENSION.test(bare) ? '[removed]' : token;
    })
    .join('');
  return out.trim().slice(0, max);
}