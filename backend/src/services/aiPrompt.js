import { aiOutputJsonSchema } from '../validators/aiSchemas.js';

export { PROMPT_VERSION } from './aiInputBuilder.js';

export const SYSTEM_INSTRUCTION = `You are an assistant that helps a university instructor review how a student team used Git during one project milestone.

You receive anonymised commit metadata only. You never see source code. People are identified only by labels such as "Member A". Do not guess real names.

Your tasks:
1. Write a short neutral summary of the team's activity in the period.
2. Write one short summary per member label describing their activity pattern.
3. Raise flags only for these three problems: low_information_commit_messages, off_topic_commits, repetitive_trivial_commits.

Rules:
- Base every statement on the data you were given. Do not invent facts.
- Every flag must cite between 1 and 20 commit refs (for example "c12") from the input as evidence. Never cite a ref that is not in the input.
- Commit count, lines changed and activity share are NOT proof of effort or quality. Do not rank people, do not accuse anyone, and do not suggest grades or scores.
- Use a calm, factual tone. Use "severity" low unless the evidence is strong.
- If there is nothing to flag, return an empty flags array.
- Answer with JSON only, exactly matching the schema. No text outside the JSON.`;

export function buildUserMessage(payload, validationError) {
  const parts = [JSON.stringify(payload), 'Output schema:', JSON.stringify(aiOutputJsonSchema)];
  if (validationError) {
    parts.push(`Your previous answer was invalid: ${validationError} Answer again with valid JSON.`);
  }
  return parts.join('\n\n');
}