import { createHash } from 'node:crypto';
import { env } from '../config/env.js';
import { withTransaction } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { runInBackground } from '../jobs/jobRunner.js';
import * as aiReportModel from '../models/aiReportModel.js';
import * as aiFlagModel from '../models/aiFlagModel.js';
import * as commitModel from '../models/commitModel.js';
import * as milestoneModel from '../models/milestoneModel.js';
import * as submissionModel from '../models/submissionModel.js';
import * as teamModel from '../models/teamModel.js';
import * as teamMemberModel from '../models/teamMemberModel.js';
import * as userModel from '../models/userModel.js';
import { buildAiInput } from './aiInputBuilder.js';
import { buildUserMessage, PROMPT_VERSION, SYSTEM_INSTRUCTION } from './aiPrompt.js';
import { parseOutput, resolveOutput } from './aiOutput.js';
import { callGemini } from './geminiClient.js';
import { resolvePeriod } from './periodService.js';
import { recomputeSubmissionStatus } from './submissionStatusService.js';
import { aiOutputJsonSchema } from '../validators/aiSchemas.js';

const HOURLY_LIMIT = 10;
const KNOWN_ERRORS = ['AI_UNAVAILABLE', 'AI_INVALID_OUTPUT'];

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const addTokens = (total, value) => (value == null ? total : (total ?? 0) + value);

export function toReviewDto(row, { result = null, flags = null } = {}) {
  return {
    id: row.id,
    submissionId: row.submission_id,
    status: row.status,
    model: row.model,
    promptVersion: row.prompt_version,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    requestedBy: { id: row.requested_by, fullName: row.requested_by_name },
    createdAt: row.created_at,
    completedAt: row.completed_at,
    dismissedAt: row.dismissed_at,
    errorCode: row.error_code,
    errorMessage: row.error_message,
    result,
    flags,
    tokensInput: row.tokens_input,
    tokensOutput: row.tokens_output,
  };
}

export async function requestReview(user, submissionId) {
  const submission = await submissionModel.findById(submissionId);
  if (!submission) throw new AppError('NOT_FOUND', 404, 'Submission not found.');

  if ((await aiReportModel.countRecentByUser(user.id)) >= HOURLY_LIMIT) {
    throw new AppError('RATE_LIMITED', 429, 'You can request at most 10 AI reviews per hour.');
  }

  const team = await teamModel.findById(submission.team_id);
  const milestone = await milestoneModel.findById(submission.milestone_id);
  const period = await resolvePeriod(user, team, milestone.id);
  const commits = await commitModel.listForAi(
    team.id,
    period.start,
    period.end,
    period.excludeMerge,
    period.excludeBot
  );
  if (!commits.length) {
    throw new AppError('NO_COMMIT_DATA', 422, 'There are no counted commits in this period.');
  }
  const members = await teamMemberModel.listByTeam(team.id);
  const input = buildAiInput({ commits, members, teamName: team.name, milestone, period });

  let report;
  try {
    report = await aiReportModel.insert({
      submissionId: submission.id,
      requestedBy: user.id,
      model: env.GEMINI_MODEL,
      promptVersion: PROMPT_VERSION,
      periodStart: period.start,
      periodEnd: period.end,
      labelMap: input.labelMap,
      metricsSnapshot: input.metricsSnapshot,
    });
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError('AI_REVIEW_IN_PROGRESS', 409, 'A review is already running.');
    }
    throw err;
  }

  runInBackground(() => runReview(report.id, submission.id, input), `ai-review ${report.id}`);
  return toReviewDto({ ...report, requested_by_name: user.fullName });
}

async function findReview(reviewId) {
  const row = await aiReportModel.findById(reviewId);
  if (!row) throw new AppError('NOT_FOUND', 404, 'AI review not found.');
  return row;
}

// Real names and commit URLs are added only here, at view time.
async function buildReviewDto(row) {
  if (row.status !== 'completed') return toReviewDto(row);

  const submission = await submissionModel.findById(row.submission_id);
  const flagRows = await aiFlagModel.listByReport(row.id);

  const userIds = new Set(
    [...Object.values(row.label_map), ...flagRows.map((f) => f.member_user_id)].filter(Boolean)
  );
  const users = await Promise.all([...userIds].map((id) => userModel.findById(id)));
  const members = new Map(
    users.filter(Boolean).map((u) => [u.id, { userId: u.id, fullName: u.full_name }])
  );

  const shas = [...new Set(flagRows.flatMap((f) => f.evidence_commit_shas))];
  const commits = await commitModel.listUrlsByShas(submission.team_id, shas);
  const urls = new Map(commits.map((c) => [c.sha, c.html_url]));

  const result = {
    summary: row.result.summary,
    memberSummaries: row.result.memberSummaries.map((m) => ({
      label: m.label,
      member: members.get(row.label_map[m.label]) ?? null,
      summary: m.summary,
    })),
    droppedFlagCount: row.result.droppedFlagCount,
  };
  const flags = flagRows.map((f) => ({
    id: f.id,
    flagType: f.flag_type,
    severity: f.severity,
    member: members.get(f.member_user_id) ?? null,
    title: f.title,
    description: f.description,
    evidenceCommits: f.evidence_commit_shas.map((sha) => ({ sha, htmlUrl: urls.get(sha) ?? null })),
  }));
  return toReviewDto(row, { result, flags });
}

export async function listReviews(submissionId, includeDismissed) {
  const submission = await submissionModel.findById(submissionId);
  if (!submission) throw new AppError('NOT_FOUND', 404, 'Submission not found.');
  const rows = await aiReportModel.listBySubmission(submission.id, includeDismissed);
  return Promise.all(rows.map(buildReviewDto));
}

export async function getReview(reviewId) {
  return buildReviewDto(await findReview(reviewId));
}

export async function dismissReview(user, reviewId) {
  const row = await findReview(reviewId);
  await withTransaction(async (client) => {
    await submissionModel.lockById(row.submission_id, client);
    await aiReportModel.dismiss(row.id, user.id, client);
    await recomputeSubmissionStatus(row.submission_id, client);
  });
  return getReview(row.id);
}

// Must never leave the report pending.
async function runReview(reportId, submissionId, input) {
  const usage = { inputHash: null, tokensInput: null, tokensOutput: null };
  try {
    let output;
    let validationError;
    for (let attempt = 0; !output; attempt += 1) {
      const response = await callGemini({
        system: SYSTEM_INSTRUCTION,
        input: buildUserMessage(input.payload, validationError),
        schema: aiOutputJsonSchema,
      });
      usage.inputHash ??= sha256(response.body);
      usage.tokensInput = addTokens(usage.tokensInput, response.tokensInput);
      usage.tokensOutput = addTokens(usage.tokensOutput, response.tokensOutput);
      try {
        output = parseOutput(response.text);
      } catch (err) {
        if (attempt >= 1) throw err;
        validationError = err.message;
      }
    }

    const { result, flags } = resolveOutput(output, input);
    await withTransaction(async (client) => {
      await submissionModel.lockById(submissionId, client);
      const saved = await aiReportModel.complete(reportId, { result, ...usage }, client);
      if (!saved) return;
      await aiFlagModel.insertMany(reportId, flags, client);
      await recomputeSubmissionStatus(submissionId, client);
    });
  } catch (err) {
    console.error(`AI review ${reportId} failed:`, err);
    const known = KNOWN_ERRORS.includes(err.code);
    await aiReportModel.fail(reportId, {
      errorCode: known ? err.code : 'AI_UNAVAILABLE',
      errorMessage: known ? err.message : 'The review could not be completed.',
      ...usage,
    });
  }
}