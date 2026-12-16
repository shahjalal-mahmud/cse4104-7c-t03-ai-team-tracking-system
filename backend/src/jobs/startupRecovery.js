import * as syncRunModel from '../models/githubSyncRunModel.js';
import * as aiReportModel from '../models/aiReportModel.js';

// BR-39: only one backend process exists, so every unfinished job at start is orphaned.
export async function startupRecovery() {
  const syncs = await syncRunModel.failUnfinished();
  const reports = await aiReportModel.failPending();
  console.log(`Startup recovery: ${syncs} sync run(s) and ${reports} AI report(s) marked INTERRUPTED.`);
}