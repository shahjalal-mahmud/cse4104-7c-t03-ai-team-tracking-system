import { env } from '../src/config/env.js';
import { callGemini } from '../src/services/geminiClient.js';

try {
  const result = await callGemini({
    system: 'Answer with JSON only.',
    input: 'Return status "ok" and a short greeting as message.',
    schema: {
      type: 'object',
      properties: { status: { type: 'string' }, message: { type: 'string' } },
      required: ['status', 'message'],
    },
  });
  console.log('Model:', env.GEMINI_MODEL);
  console.log('Answer:', JSON.parse(result.text));
  console.log('Tokens in/out:', result.tokensInput, result.tokensOutput);
  process.exit(0);
} catch (err) {
  console.error('Gemini smoke test failed:', err.code ?? '', err.message);
  process.exit(1);
}