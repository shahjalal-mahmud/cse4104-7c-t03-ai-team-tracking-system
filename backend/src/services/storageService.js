import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { SIGNED_URL_SECONDS } from '../config/constants.js';

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const bucket = () => supabase.storage.from(env.SUPABASE_BUCKET);
const upstream = (msg) => new AppError('UPSTREAM_ERROR', 502, msg);

export const sanitiseFilename = (name) =>
  String(name).replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\.+/, '').slice(-100) || 'file';

// {teamId}/{milestoneId}/{requirementKey}/{uuid}-{sanitisedFilename}
export const buildObjectPath = ({ teamId, milestoneId, requirementKey, filename }) =>
  `${teamId}/${milestoneId}/${requirementKey}/${randomUUID()}-${sanitiseFilename(filename)}`;

// Best effort: never throws.
export async function removeObjects(paths) {
  if (!paths.length) return;
  try {
    const { error } = await bucket().remove(paths);
    if (error) console.error('Storage delete failed:', error.message);
  } catch (err) {
    console.error('Storage delete failed:', err);
  }
}

// items: [{ path, buffer, contentType }]. On any failure deletes what was uploaded and throws UPSTREAM_ERROR.
export async function uploadMany(items) {
  const done = [];
  try {
    for (const it of items) {
      const { error } = await bucket().upload(it.path, it.buffer, { contentType: it.contentType, upsert: false });
      if (error) throw upstream('File storage is not available right now.');
      done.push(it.path);
    }
  } catch (err) {
    await removeObjects(done);
    throw err instanceof AppError ? err : upstream('File storage is not available right now.');
  }
}

export async function createSignedUrl(path) {
  const { data, error } = await bucket().createSignedUrl(path, SIGNED_URL_SECONDS);
  if (error || !data?.signedUrl) throw upstream('Could not create a download link.');
  return data.signedUrl;
}