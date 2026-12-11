const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const env = {
  port: parseInt(process.env.PORT, 10) || 5005,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl:
    process.env.CLIENT_URL ||
    'https://ai-study-assistant-mu-mauve.vercel.app,http://localhost:5175',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'test-jwt-secret-key-min-32-characters-long' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  openaiApiKey: process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || '',
  openaiBaseUrl:
    process.env.OPENAI_BASE_URL ||
    (process.env.GEMINI_API_KEY
      ? 'https://generativelanguage.googleapis.com/v1beta/openai/'
      : 'https://api.openai.com/v1'),
  openaiChatModel:
    process.env.OPENAI_CHAT_MODEL ||
    (process.env.GEMINI_API_KEY ? 'gemini-3.5-flash-lite' : 'gpt-4o-mini'),
  openaiEmbeddingModel:
    process.env.OPENAI_EMBEDDING_MODEL ||
    (process.env.GEMINI_API_KEY ? 'gemini-embedding-001' : 'text-embedding-3-small'),
  aiTimeoutMs: parseInt(process.env.AI_TIMEOUT_MS, 10) || 25000,
  pineconeApiKey: process.env.PINECONE_API_KEY || '',
  pineconeIndexName: process.env.PINECONE_INDEX_NAME || 'darsh-gpt-notes',
  pineconeDimension: parseInt(process.env.PINECONE_DIMENSION, 10) || 1536,
  redisUrl: process.env.REDIS_URL || '',
  aiRateLimitPerMin: parseInt(process.env.AI_RATE_LIMIT_PER_MIN, 10) || 20,
};

module.exports = env;
