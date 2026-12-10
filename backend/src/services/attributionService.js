import { pool } from '../config/db.js';
import * as memberModel from '../models/teamMemberModel.js';
import * as commitModel from '../models/commitModel.js';

const NOREPLY = /^(?:\d+\+)?([^@]+)@users\.noreply\.github\.com$/i;

// BR-18: login, then email, then noreply username. Returns (login, email) => userId | null.
export function buildMatcher(members) {
  const byLogin = new Map();
  const byEmail = new Map();
  for (const m of members) {
    byLogin.set(m.github_username.toLowerCase(), m.user_id);
    byEmail.set(m.email.toLowerCase(), m.user_id);
  }
  return (loginRaw, emailRaw) => {
    const login = (loginRaw || '').toLowerCase();
    const email = (emailRaw || '').toLowerCase();
    let userId = (login && byLogin.get(login)) || (email && byEmail.get(email)) || null;
    if (!userId) {
      const m = NOREPLY.exec(email);
      if (m) userId = byLogin.get(m[1].toLowerCase()) || null;
    }
    return userId;
  };
}

// No GitHub call. Returns the number of changed commits.
export async function recomputeAttribution(teamId, client = pool) {
  const match = buildMatcher(await memberModel.listByTeam(teamId, client));
  const commits = await commitModel.listByTeam(teamId, client);
  let changed = 0;
  for (const c of commits) {
    const userId = match(c.author_login, c.author_email);
    if ((c.member_user_id || null) !== userId) {
      await commitModel.setMemberForCommit(c.id, userId, client);
      changed += 1;
    }
  }
  return changed;
}