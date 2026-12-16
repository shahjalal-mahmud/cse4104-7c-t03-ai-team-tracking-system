import app from './app.js';
import { env } from './config/env.js';
import { startupRecovery } from './jobs/startupRecovery.js';

await startupRecovery();

app.listen(env.PORT, () => {
  console.log(`CourseLens API listening on port ${env.PORT} (${env.NODE_ENV})`);
});