const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Note = require('../src/models/Note');
const Conversation = require('../src/models/Conversation');
const Message = require('../src/models/Message');
const vectorStore = require('../src/services/rag/vectorStore.service');
const aiClient = require('../src/services/ai/aiClient.service');
const { signToken } = require('../src/services/auth/auth.service');

jest.mock('../src/models/User');
jest.mock('../src/models/Note');
jest.mock('../src/models/Conversation');
jest.mock('../src/models/Message');
jest.mock('../src/services/rag/vectorStore.service', () => ({
  queryNoteVectors: jest.fn(),
  indexNoteChunks: jest.fn(),
  deleteNoteVectors: jest.fn(),
}));
jest.mock('../src/services/ai/aiClient.service', () => {
  const actual = jest.requireActual('../src/services/ai/aiClient.service');
  return {
    ...actual,
    chatCompletion: jest.fn(),
  };
});

describe('RAG Study Chat API (/api/chat)', () => {
  const userId = '507f1f77bcf86cd799439011';
  const token = signToken(userId);

  beforeEach(() => {
    jest.clearAllMocks();
    User.findById.mockResolvedValue({ _id: userId, name: 'Darsh', email: 'darsh@example.com' });
    Conversation.create.mockImplementation((doc) =>
      Promise.resolve({
        ...doc,
        _id: '507f1f77bcf86cd799439055',
        save: jest.fn().mockResolvedValue(true),
      })
    );
    Message.create.mockImplementation((doc) =>
      Promise.resolve({ ...doc, _id: `msg_${Math.random()}` })
    );
    Message.find.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([]),
        }),
      }),
    });
  });

  it('returns grounded answer with page citations and filters by userId', async () => {
    vectorStore.queryNoteVectors.mockResolvedValue([
      {
        id: 'vec_1',
        score: 0.88,
        noteId: '507f1f77bcf86cd799439088',
        noteTitle: 'OS Lecture 4',
        pageNumber: 7,
        text: 'Thrashing occurs when a system spends more time paging than executing.',
      },
    ]);
    aiClient.chatCompletion.mockResolvedValue(
      'Thrashing happens when excessive paging reduces CPU utilization [OS Lecture 4, p.7].'
    );

    const res = await request(app)
      .post('/api/chat/ask')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'What is thrashing?' });

    expect(res.statusCode).toBe(200);
    expect(vectorStore.queryNoteVectors).toHaveBeenCalledWith(
      expect.objectContaining({ userId })
    );
    expect(res.body.data.assistantMessage.grounded).toBe(true);
    expect(res.body.data.assistantMessage.notFoundInNotes).toBe(false);
    expect(res.body.data.assistantMessage.citations[0].pageNumber).toBe(7);
  });

  it('returns notFoundInNotes=true and does not call LLM when no relevant chunks exist', async () => {
    vectorStore.queryNoteVectors.mockResolvedValue([
      { id: 'vec_low', score: 0.1, noteId: 'n1', noteTitle: 'Unrelated', pageNumber: 1, text: '...' },
    ]);

    const res = await request(app)
      .post('/api/chat/ask')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'What is quantum chromodynamics?' });

    expect(res.statusCode).toBe(200);
    expect(aiClient.chatCompletion).not.toHaveBeenCalled();
    expect(res.body.data.assistantMessage.grounded).toBe(false);
    expect(res.body.data.assistantMessage.notFoundInNotes).toBe(true);
  });

  it('blocks querying notes not owned by the authenticated user', async () => {
    Note.countDocuments.mockResolvedValue(0);

    const res = await request(app)
      .post('/api/chat/ask')
      .set('Authorization', `Bearer ${token}`)
      .send({
        question: 'Summarize this',
        noteIds: ['507f1f77bcf86cd799439088'],
      });

    expect(res.statusCode).toBe(403);
  });
});
