const path = require('path');
const Note = require('../../models/Note');
const Subject = require('../../models/Subject');
const DocumentChunk = require('../../models/DocumentChunk');
const ApiError = require('../../utils/ApiError');
const { extractTextFromBuffer } = require('./textExtractor.service');
const { chunkPages } = require('./chunker.service');

const createNoteFromUpload = async ({
  userId,
  subjectId,
  title,
  file,
  indexChunksFn = null,
}) => {
  if (!file) {
    throw new ApiError(400, 'Please attach a PDF or TXT file');
  }

  const subject = await Subject.findOne({ _id: subjectId, userId });
  if (!subject) {
    throw new ApiError(404, 'Subject not found');
  }

  const ext = path.extname(file.originalname || '').toLowerCase().replace('.', '');
  if (!['pdf', 'txt'].includes(ext)) {
    throw new ApiError(400, 'Only PDF and TXT files are supported');
  }

  const resolvedTitle =
    (title && title.trim()) ||
    path.basename(file.originalname, path.extname(file.originalname));

  const note = await Note.create({
    userId,
    subjectId,
    title: resolvedTitle,
    originalFileName: file.originalname,
    fileType: ext,
    fileSizeBytes: file.size,
    processingStatus: 'processing',
  });

  try {
    const { fullText, pages, pageCount } = await extractTextFromBuffer(file.buffer, ext);
    const chunks = chunkPages(pages, { chunkSize: 1000, overlap: 200 });

    const chunkDocs = chunks.map((c) => ({
      userId,
      subjectId,
      noteId: note._id,
      chunkIndex: c.chunkIndex,
      pageNumber: c.pageNumber,
      text: c.text,
      vectorId: `${userId}_${note._id}_${c.chunkIndex}`,
    }));

    if (chunkDocs.length > 0) {
      await DocumentChunk.insertMany(chunkDocs);
    }

    let vectorIndexed = false;
    let processingError = '';
    if (indexChunksFn && chunkDocs.length > 0) {
      try {
        vectorIndexed = await indexChunksFn({
          userId: String(userId),
          subjectId: String(subjectId),
          noteId: String(note._id),
          noteTitle: resolvedTitle,
          chunks: chunkDocs,
        });
      } catch (vecErr) {
        processingError = `Text extracted, but vector indexing deferred: ${vecErr.message}`;
      }
    }

    note.extractedText = fullText;
    note.pages = pages;
    note.pageCount = pageCount;
    note.chunkCount = chunkDocs.length;
    note.vectorIndexed = Boolean(vectorIndexed);
    note.processingStatus = 'ready';
    note.processingError = processingError;
    await note.save();

    return note;
  } catch (err) {
    note.processingStatus = 'failed';
    note.processingError = err.message || 'Failed to process file';
    await note.save();
    throw err;
  }
};

const listNotes = async (userId, { subjectId, search, status } = {}) => {
  const filter = { userId };
  if (subjectId) filter.subjectId = subjectId;
  if (status) filter.processingStatus = status;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { originalFileName: regex }, { extractedText: regex }];
  }

  return Note.find(filter)
    .select('-extractedText -pages')
    .populate('subjectId', 'name color')
    .sort({ createdAt: -1 });
};

const getNoteById = async (userId, noteId) => {
  const note = await Note.findOne({ _id: noteId, userId }).populate('subjectId', 'name color');
  if (!note) {
    throw new ApiError(404, 'Note not found');
  }
  return note;
};

const updateNote = async (userId, noteId, updates) => {
  if (updates.subjectId) {
    const subject = await Subject.findOne({ _id: updates.subjectId, userId });
    if (!subject) {
      throw new ApiError(404, 'Target subject not found');
    }
  }

  const note = await Note.findOneAndUpdate(
    { _id: noteId, userId },
    updates,
    { new: true, runValidators: true }
  ).populate('subjectId', 'name color');

  if (!note) {
    throw new ApiError(404, 'Note not found');
  }

  if (updates.subjectId) {
    await DocumentChunk.updateMany({ userId, noteId }, { subjectId: updates.subjectId });
  }

  return note;
};

const deleteNote = async (userId, noteId, deleteVectorsFn = null) => {
  const note = await Note.findOne({ _id: noteId, userId });
  if (!note) {
    throw new ApiError(404, 'Note not found');
  }

  if (deleteVectorsFn) {
    try {
      await deleteVectorsFn(String(userId), String(noteId));
    } catch (_err) {
      // Logless safe fallback; vector cleanup is best-effort if Pinecone is unconfigured
    }
  }

  await DocumentChunk.deleteMany({ userId, noteId });
  await Note.deleteOne({ _id: noteId, userId });

  return { deletedNoteId: noteId };
};

module.exports = {
  createNoteFromUpload,
  listNotes,
  getNoteById,
  updateNote,
  deleteNote,
};
