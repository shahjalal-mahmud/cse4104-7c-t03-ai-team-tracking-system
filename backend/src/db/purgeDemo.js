import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';
import { pool, withTransaction } from '../config/db.js';
import { assertNotProduction, purgeDemoRows } from './demoShared.js';

async function run() {
  // For a deliberate one-time cleanup of a database that is now production.
  if (!process.argv.includes('--force')) assertNotProduction(env);

  const { storagePaths, counts } = await withTransaction(purgeDemoRows);

  if (storagePaths.length) {
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
    const { error } = await supabase.storage.from(env.SUPABASE_BUCKET).remove(storagePaths);
    if (error) console.warn(`Rows deleted, but storage cleanup failed: ${error.message}`);
  }

  console.log(
    `Removed ${counts.users} users, ${counts.teams} teams, ${counts.submissions} submissions.`
  );
}

run()
  .catch((err) => {
    console.error('Purge failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
