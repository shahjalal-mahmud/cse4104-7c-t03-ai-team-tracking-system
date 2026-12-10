import { pool } from '../config/db.js';
import * as submissionModel from '../models/submissionModel.js';
import * as gradeModel from '../models/gradeModel.js';
import * as aiReportModel from '../models/aiReportModel.js';

// doc 06 Section 6. The only place that writes submissions.status.
export async function recomputeSubmissionStatus(submissionId, client = pool) {
  const grade = await gradeModel.findBySubmission(submissionId, client);
  let status = 'checked';
  if (grade?.status === 'published') status = 'published';
  else if (grade?.status === 'approved') status = 'graded';
  else if (await aiReportModel.hasCompletedUndismissed(submissionId, client)) status = 'ai_reviewed';
  await submissionModel.updateStatus(submissionId, status, client);
  return status;
}