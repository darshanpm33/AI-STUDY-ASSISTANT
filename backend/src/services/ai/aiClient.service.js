const OpenAI = require('openai');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');

let cachedClient = null;

const getOpenAIClient = () => {
  if (!env.openaiApiKey) {
    throw new ApiError(503, 'AI service is not configured. Please set OPENAI_API_KEY.');
  }

  if (!cachedClient) {
    cachedClient = new OpenAI({
      apiKey: env.openaiApiKey,
      baseURL: env.openaiBaseUrl,
      timeout: env.aiTimeoutMs,
      maxRetries: 0,
    });
  }

  return cachedClient;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const withRetries = async (fn, { maxRetries = 2, baseDelayMs = 500 } = {}) => {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = err?.status || err?.statusCode;
      const isRetryable = status === 429 || status >= 500 || err?.code === 'ETIMEDOUT' || err?.code === 'ECONNRESET';
      if (!isRetryable || attempt === maxRetries) {
        break;
      }
      await sleep(baseDelayMs * (attempt + 1));
    }
  }
  throw lastError;
};

const createEmbeddings = async (texts) => {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const client = getOpenAIClient();
  try {
    const params = {
      model: env.openaiEmbeddingModel,
      input: texts,
    };
    if (env.openaiEmbeddingModel.includes('gemini-embedding')) {
      params.dimensions = env.pineconeDimension;
    }
    const response = await withRetries(() => client.embeddings.create(params));
    return response.data.map((item) => item.embedding);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, `Embedding generation failed: ${err.message || 'AI provider error'}`);
  }
};

const chatCompletion = async ({ messages, temperature = 0.3, maxTokens = 1400, jsonMode = false }) => {
  const client = getOpenAIClient();
  try {
    const params = {
      model: env.openaiChatModel,
      messages,
      temperature,
      max_tokens: maxTokens,
    };
    if (jsonMode) {
      params.response_format = { type: 'json_object' };
    }

    const response = await withRetries(() => client.chat.completions.create(params));
    const content = response?.choices?.[0]?.message?.content;
    if (!content || !content.trim()) {
      throw new ApiError(502, 'AI returned an empty response');
    }
    return content.trim();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err?.status === 429) {
      throw new ApiError(429, 'AI provider rate limit reached. Please try again shortly.');
    }
    throw new ApiError(502, `AI completion failed: ${err.message || 'AI provider error'}`);
  }
};

const parseJsonFromAI = (rawText) => {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (_err) {
    throw new ApiError(502, 'AI returned malformed structured data. Please retry.');
  }
};

module.exports = {
  createEmbeddings,
  chatCompletion,
  parseJsonFromAI,
  withRetries,
};
