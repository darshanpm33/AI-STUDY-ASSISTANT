const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const noteService = require('../services/notes/note.service');
const { indexNoteChunks, deleteNoteVectors } = require('../services/rag/vectorStore.service');
const redisService = require('../services/redis/redis.service');

const uploadNote = asyncHandler(async (req, res) => {
  const { subjectId, title } = req.body;
  if (!subjectId) {
    throw new ApiError(400, 'subjectId is required');
  }

  const note = await noteService.createNoteFromUpload({
    userId: req.user._id,
    subjectId,
    title,
    file: req.file,
    indexChunksFn: indexNoteChunks,
  });
  await redisService.delCache(`dashboard:${req.user._id}`);

  res.status(201).json(new ApiResponse(201, { note }, 'Note uploaded and processed'));
});

const getNotes = asyncHandler(async (req, res) => {
  const notes = await noteService.listNotes(req.user._id, req.query);
  res.status(200).json(new ApiResponse(200, { notes }, 'Notes fetched'));
});

const getNote = asyncHandler(async (req, res) => {
  const note = await noteService.getNoteById(req.user._id, req.params.id);
  res.status(200).json(new ApiResponse(200, { note }, 'Note fetched'));
});

const updateNote = asyncHandler(async (req, res) => {
  const note = await noteService.updateNote(req.user._id, req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { note }, 'Note updated'));
});

const deleteNote = asyncHandler(async (req, res) => {
  const result = await noteService.deleteNote(req.user._id, req.params.id, deleteNoteVectors);
  await redisService.delCache(`dashboard:${req.user._id}`);
  res.status(200).json(new ApiResponse(200, result, 'Note deleted'));
});

module.exports = {
  uploadNote,
  getNotes,
  getNote,
  updateNote,
  deleteNote,
};
