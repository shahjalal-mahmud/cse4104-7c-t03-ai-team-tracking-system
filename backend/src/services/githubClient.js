import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { GITHUB_MAX_RETRIES, GITHUB_RETRY_DELAYS_MS } from '../config/constants.js';

const API = 'https://api.github.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const unreachable = () =>
  new AppError('REPOSITORY_UNREACHABLE', 422, 'Repository not found, not reachable or not public.');
const limited = () =>
  new AppError('GITHUB_RATE_LIMITED', 422, 'GitHub rate limit reached. Try again later.');

const repoPath = (owner, name) => `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;

const rawGet = (path) =>
  fetch(API + path, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'courselens',
    },
    signal: AbortSignal.timeout(15000),
  });

const isRateLimited = (res, body) =>
  res.status === 429 ||
  (res.status === 403 &&
    (res.headers.get('x-ratelimit-remaining') === '0' ||
      res.headers.has('retry-after') ||
      /rate limit/i.test(body?.message || '')));

// Returns { owner, name, htmlUrl } as GitHub reports them. Only public repositories pass.
export async function getRepository(owner, name) {
  let res;
  let body = null;
  try {
    res = await rawGet(repoPath(owner, name));
    body = await res.json().catch(() => null);
  } catch {
    throw unreachable();
  }
  if (isRateLimited(res, body)) throw limited();
  if (res.status !== 200) throw unreachable();
  if (!body || body.private !== false || !body.owner?.login || !body.name) throw unreachable();
  return { owner: body.owner.login, name: body.name, htmlUrl: body.html_url };
}

// Sync requests: 2 retries after 2 s / 6 s on network errors and 5xx; 4xx never retried.
async function request(path, { allowEmpty = false } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    let res = null;
    let body = null;
    try {
      res = await rawGet(path);
      body = await res.json().catch(() => null);
    } catch {
      res = null;
    }
    if (!res || res.status >= 500) {
      if (attempt < GITHUB_MAX_RETRIES) {
        await sleep(GITHUB_RETRY_DELAYS_MS[attempt]);
        continue;
      }
      throw new AppError('UPSTREAM_ERROR', 502, 'GitHub is not reachable right now.');
    }
    if (res.ok) return body;
    if (isRateLimited(res, body)) throw limited();
    if (res.status === 404) {
      throw new AppError('GITHUB_REPO_NOT_FOUND', 404, 'Repository not found or not public.');
    }
    if (res.status === 409 && allowEmpty) return [];
    throw new AppError('UPSTREAM_ERROR', 502, `GitHub returned HTTP ${res.status}.`);
  }
}

const normalize = (c) => ({
  sha: c.sha,
  authorLogin: c.author?.login ?? null,
  authorType: c.author?.type ?? null,
  authorName: c.commit?.author?.name ?? '',
  authorEmail: c.commit?.author?.email ?? '',
  authoredAt: c.commit?.author?.date,
  committedAt: c.commit?.committer?.date ?? c.commit?.author?.date,
  message: c.commit?.message ?? '',
  parentsCount: (c.parents || []).length,
  htmlUrl: c.html_url,
});

export async function listBranches(owner, name) {
  const out = [];
  for (let page = 1; page <= 5; page += 1) {
    const data = await request(`${repoPath(owner, name)}/branches?per_page=100&page=${page}`, { allowEmpty: true });
    out.push(...data.map((b) => b.name));
    if (data.length < 100) break;
  }
  return out;
}

// Newest first, at most `max` commits of one branch since `sinceISO`.
export async function listCommits(owner, name, branch, sinceISO, max = 2000) {
  const out = [];
  for (let page = 1; out.length < max; page += 1) {
    const q = `sha=${encodeURIComponent(branch)}&since=${encodeURIComponent(sinceISO)}&per_page=100&page=${page}`;
    const data = await request(`${repoPath(owner, name)}/commits?${q}`, { allowEmpty: true });
    out.push(...data.map(normalize));
    if (data.length < 100) break;
  }
  return out.slice(0, max);
}

export async function getCommit(owner, name, sha) {
  const c = await request(`${repoPath(owner, name)}/commits/${sha}`);
  return {
    ...normalize(c),
    additions: c.stats?.additions ?? 0,
    deletions: c.stats?.deletions ?? 0,
    filesChanged: c.files?.length ?? 0,
  };
}