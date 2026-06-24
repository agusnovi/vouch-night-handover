const Anthropic = require('@anthropic-ai/sdk');

let client = null;

function getClient() {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY environment variable is not set');
    client = new Anthropic({ apiKey });
  }
  return client;
}

async function generate(prompt, { temperature = 0.1, jsonMode = false } = {}) {
  const anthropic = getClient();

  const systemPrompt = jsonMode
    ? 'You are a precise data extraction assistant. Always respond with valid JSON only. No explanation, no markdown, no extra text — just the raw JSON.'
    : 'You are a precise assistant. Follow instructions exactly.';

  const message = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 4096,
    temperature,
    system: systemPrompt,
    messages: [{ role: 'user', content: prompt }],
  });

  return message.content[0].text;
}

module.exports = { generate };
