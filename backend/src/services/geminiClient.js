import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const TIMEOUT_MS = 30000;
const RETRY_DELAYS_MS = [2000, 6000];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const unavailable = (message) => new AppError('AI_UNAVAILABLE', 502, message);

function readText(data) {
  return (data.steps ?? [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? [])
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('');
}

export async function callGemini({ system, input, schema }) {
  if (!env.GEMINI_API_KEY) throw unavailable('GEMINI_API_KEY is not set.');

  const body = JSON.stringify({
    model: env.GEMINI_MODEL,
    system_instruction: system,
    input,
    store: false,
    generation_config: { temperature: 0.2, top_p: 0.9 },
    response_format: { type: 'text', mime_type: 'application/json', schema },
  });

  for (let attempt = 0; ; attempt += 1) {
    let retryable = true;
    let reason;

    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });

      if (res.ok) {
        const data = await res.json();
        return {
          text: readText(data),
          body,
          tokensInput: data.usage?.total_input_tokens ?? null,
          tokensOutput: data.usage?.total_output_tokens ?? null,
        };
      }

      retryable = res.status === 429 || res.status >= 500;
      reason = `Gemini returned HTTP ${res.status}.`;
      reason += ` ${(await res.text()).slice(0, 300)}`;
    } catch (err) {
      reason = `Gemini request failed: ${err.message}`;
    }

    if (!retryable || attempt >= RETRY_DELAYS_MS.length) throw unavailable(reason);
    await sleep(RETRY_DELAYS_MS[attempt]);
  }
}