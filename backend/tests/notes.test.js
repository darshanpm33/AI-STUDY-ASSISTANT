const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Subject = require('../src/models/Subject');
const Note = require('../src/models/Note');
const DocumentChunk = require('../src/models/DocumentChunk');
const { signToken } = require('../src/services/auth/auth.service');
const { chunkPages } = require('../src/services/notes/chunker.service');

jest.mock('../src/models/User');
jest.mock('../src/models/Subject');
jest.mock('../src/models/Note');
jest.mock('../src/models/DocumentChunk');
jest.mock('../src/services/rag/vectorStore.service', () => ({
  indexNoteChunks: jest.fn().mockResolvedValue(false),
  deleteNoteVectors: jest.fn().mockResolvedValue(undefined),
}));

describe('Subjects & Notes API + Chunker', () => {
  const userA = { _id: '507f1f77bcf86cd799439011', name: 'Alice', email: 'alice@example.com' };
  const userB = { _id: '507f1f77bcf86cd799439022', name: 'Bob', email: 'bob@example.com' };
  const tokenA = signToken(userA._id);
  const tokenB = signToken(userB._id);

  beforeEach(() => {
    jest.clearAllMocks();
    User.findById.mockImplementation((id) => {
      if (id === userA._id) return Promise.resolve(userA);
      if (id === userB._id) return Promise.resolve(userB);
      return Promise.resolve(null);
    });
  });

  describe('Subject CRUD', () => {
    it('creates a subject for authenticated user', async () => {
      Subject.findOne.mockResolvedValue(null);
      Subject.create.mockResolvedValue({
        _id: '507f1f77bcf86cd799439099',
        userId: userA._id,
        name: 'Operating Systems',
        color: '#7c3aed',
      });

      const res = await request(app)
        .post('/api/subjects')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ name: 'Operating Systems', description: 'Processes & memory' });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.subject.name).toBe('Operating Systems');
    });

    it('prevents cross-user access to another user subject', async () => {
      Subject.findOne.mockResolvedValue(null); // { _id, userId: userB._id } returns null

      const res = await request(app)
        .get('/api/subjects/507f1f77bcf86cd799439099')
        .set('Authorization', `Bearer ${tokenB}`);

      expect(res.statusCode).toBe(404);
    });
  });

  describe('Notes Upload & Security', () => {
    it('rejects unsupported file types like .png with 400', async () => {
      const res = await request(app)
        .post('/api/notes/upload')
        .set('Authorization', `Bearer ${tokenA}`)
        .field('subjectId', '507f1f77bcf86cd799439099')
        .attach('file', Buffer.from('fake-png-bytes'), {
          filename: 'diagram.png',
          contentType: 'image/png',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('processes a valid TXT upload into chunks', async () => {
      const subjectId = '507f1f77bcf86cd799439099';
      Subject.findOne.mockResolvedValue({ _id: subjectId, userId: userA._id, name: 'OS' });

      const mockNote = {
        _id: '507f1f77bcf86cd799439088',
        userId: userA._id,
        subjectId,
        title: 'Virtual Memory',
        fileType: 'txt',
        processingStatus: 'processing',
        save: jest.fn().mockResolvedValue(true),
      };
      Note.create.mockResolvedValue(mockNote);
      DocumentChunk.insertMany.mockResolvedValue([]);

      const res = await request(app)
        .post('/api/notes/upload')
        .set('Authorization', `Bearer ${tokenA}`)
        .field('subjectId', subjectId)
        .field('title', 'Virtual Memory')
        .attach('file', Buffer.from('Paging allows physical memory of a process to be non-contiguous.'), {
          filename: 'vm.txt',
          contentType: 'text/plain',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.note.processingStatus).toBe('ready');
      expect(res.body.data.note.chunkCount).toBe(1);
    });

    it('prevents cross-user note access', async () => {
      Note.findOne.mockReturnValue({
        populate: jest.fn().mockResolvedValue(null),
      });

      const res = await request(app)
        .get('/api/notes/507f1f77bcf86cd799439088')
        .set('Authorization', `Bearer ${tokenB}`);

      expect(res.statusCode).toBe(404);
    });
  });

  describe('Page-aware Chunker', () => {
    it('preserves pageNumber and creates overlapping chunks for long pages', () => {
      const longText = 'word '.repeat(500).trim(); // ~2500 chars
      const chunks = chunkPages(
        [
          { pageNumber: 1, text: 'Short intro page.' },
          { pageNumber: 2, text: longText },
        ],
        { chunkSize: 1000, overlap: 200 }
      );

      expect(chunks[0].pageNumber).toBe(1);
      expect(chunks.length).toBeGreaterThan(2);
      expect(chunks.slice(1).every((c) => c.pageNumber === 2)).toBe(true);
    });
  });
});
