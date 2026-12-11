const { Pinecone } = require('@pinecone-database/pinecone');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { createEmbeddings } = require('../ai/aiClient.service');

let pineconeIndex = null;

const isVectorStoreConfigured = () =>
  Boolean(env.pineconeApiKey && env.pineconeIndexName && env.openaiApiKey);

const getIndex = () => {
  if (!env.pineconeApiKey || !env.pineconeIndexName) {
    throw new ApiError(503, 'Pinecone vector database is not configured');
  }
  if (!pineconeIndex) {
    const pc = new Pinecone({ apiKey: env.pineconeApiKey });
    pineconeIndex = pc.index(env.pineconeIndexName);
  }
  return pineconeIndex;
};

const indexNoteChunks = async ({ userId, subjectId, noteId, noteTitle, chunks }) => {
  if (!isVectorStoreConfigured()) {
    return false;
  }

  const index = getIndex();
  const batchSize = 50;

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const embeddings = await createEmbeddings(batch.map((c) => c.text));

    const vectors = batch.map((chunk, idx) => ({
      id: chunk.vectorId,
      values: embeddings[idx],
      metadata: {
        userId: String(userId),
        subjectId: String(subjectId),
        noteId: String(noteId),
        noteTitle: String(noteTitle || ''),
        pageNumber: Number(chunk.pageNumber || 1),
        chunkIndex: Number(chunk.chunkIndex),
        text: chunk.text.slice(0, 1500),
      },
    }));

    await index.upsert(vectors);
  }

  return true;
};

const queryNoteVectors = async ({ userId, queryText, noteIds = [], subjectId = null, topK = 5 }) => {
  if (!env.pineconeApiKey || !env.pineconeIndexName) {
    throw new ApiError(503, 'Pinecone vector database is not configured');
  }

  const [queryEmbedding] = await createEmbeddings([queryText]);
  const index = getIndex();

  const filter = { userId: { $eq: String(userId) } };
  if (Array.isArray(noteIds) && noteIds.length > 0) {
    filter.noteId = { $in: noteIds.map(String) };
  } else if (subjectId) {
    filter.subjectId = { $eq: String(subjectId) };
  }

  const result = await index.query({
    vector: queryEmbedding,
    topK,
    includeMetadata: true,
    filter,
  });

  return (result.matches || []).map((m) => ({
    id: m.id,
    score: m.score || 0,
    noteId: m.metadata?.noteId,
    noteTitle: m.metadata?.noteTitle || 'Uploaded Note',
    pageNumber: m.metadata?.pageNumber || 1,
    chunkIndex: m.metadata?.chunkIndex ?? 0,
    text: m.metadata?.text || '',
  }));
};

const deleteNoteVectors = async (userId, noteId) => {
  if (!env.pineconeApiKey || !env.pineconeIndexName) {
    return;
  }

  const index = getIndex();
  try {
    await index.deleteMany({
      userId: { $eq: String(userId) },
      noteId: { $eq: String(noteId) },
    });
  } catch (err) {
    if (env.nodeEnv !== 'test') {
      console.warn('Pinecone vector cleanup warning:', err.message);
    }
  }
};

module.exports = {
  isVectorStoreConfigured,
  indexNoteChunks,
  queryNoteVectors,
  deleteNoteVectors,
};
