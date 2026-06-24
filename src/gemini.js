const { GoogleGenerativeAI } = require('@google/generative-ai');

let client = null;

function getClient() {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY environment variable is not set');
    client = new GoogleGenerativeAI(apiKey);
  }
  return client;
}

async function generate(prompt, { temperature = 0.1, jsonMode = false } = {}) {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      temperature,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  });

  const result = await model.generateContent(prompt);
  return result.response.text();
}

module.exports = { generate };
