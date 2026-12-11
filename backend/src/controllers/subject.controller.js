const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const subjectService = require('../services/notes/subject.service');
const { deleteNoteVectors } = require('../services/rag/vectorStore.service');
const redisService = require('../services/redis/redis.service');

const createSubject = asyncHandler(async (req, res) => {
  const subject = await subjectService.createSubject(req.user._id, req.body);
  await redisService.delCache(`dashboard:${req.user._id}`);
  res.status(201).json(new ApiResponse(201, { subject }, 'Subject created'));
});

const getSubjects = asyncHandler(async (req, res) => {
  const subjects = await subjectService.listSubjects(req.user._id);
  res.status(200).json(new ApiResponse(200, { subjects }, 'Subjects fetched'));
});

const getSubject = asyncHandler(async (req, res) => {
  const subject = await subjectService.getSubjectById(req.user._id, req.params.id);
  res.status(200).json(new ApiResponse(200, { subject }, 'Subject fetched'));
});

const updateSubject = asyncHandler(async (req, res) => {
  const subject = await subjectService.updateSubject(req.user._id, req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { subject }, 'Subject updated'));
});

const deleteSubject = asyncHandler(async (req, res) => {
  const result = await subjectService.deleteSubject(
    req.user._id,
    req.params.id,
    (userId, noteId) => deleteNoteVectors(String(userId), String(noteId))
  );
  await redisService.delCache(`dashboard:${req.user._id}`);
  res.status(200).json(new ApiResponse(200, result, 'Subject deleted'));
});

module.exports = {
  createSubject,
  getSubjects,
  getSubject,
  updateSubject,
  deleteSubject,
};
