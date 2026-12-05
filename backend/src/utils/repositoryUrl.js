export const REPOSITORY_URL_REGEX =
  /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(\.git)?\/?$/;

// Returns { owner, name } or null
export function parseRepositoryUrl(url) {
  if (typeof url !== 'string') return null;
  const m = REPOSITORY_URL_REGEX.exec(url);
  return m ? { owner: m[1], name: m[2] } : null;
}

export const canonicalRepositoryUrl = (owner, name) => `https://github.com/${owner}/${name}`;