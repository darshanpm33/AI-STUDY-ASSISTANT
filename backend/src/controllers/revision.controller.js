const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const revisionService = require('../services/revision/revision.service');

const createFlashcard = asyncHandler(async (req, res) => {
  const flashcard = await revisionService.createFlashcard(req.user._id, req.body);
  res.status(201).json(new ApiResponse(201, { flashcard }, 'Flashcard created'));
});

const generateFlashcards = asyncHandler(async (req, res) => {
  const flashcards = await revisionService.generateFlashcards(req.user._id, req.body);
  res.status(201).json(new ApiResponse(201, { flashcards }, 'Flashcards generated'));
});

const getFlashcards = asyncHandler(async (req, res) => {
  const flashcards = await revisionService.listFlashcards(req.user._id, req.query);
  res.status(200).json(new ApiResponse(200, { flashcards }, 'Flashcards fetched'));
});

const reviewFlashcard = asyncHandler(async (req, res) => {
  const flashcard = await revisionService.reviewFlashcard(req.user._id, req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { flashcard }, 'Flashcard review recorded'));
});

const deleteFlashcard = asyncHandler(async (req, res) => {
  const result = await revisionService.deleteFlashcard(req.user._id, req.params.id);
  res.status(200).json(new ApiResponse(200, result, 'Flashcard deleted'));
});

const generateSummary = asyncHandler(async (req, res) => {
  const result = await revisionService.generateRevisionSummary(req.user._id, req.body);
  res.status(200).json(new ApiResponse(200, result, 'Revision summary generated'));
});

const syncRevisions = asyncHandler(async (req, res) => {
  const created = await revisionService.syncWeakTopicsToRevision(req.user._id);
  res.status(200).json(new ApiResponse(200, { created }, 'Weak topics synced to revision schedule'));
});

const getRevisions = asyncHandler(async (req, res) => {
  const schedules = await revisionService.listRevisionSchedules(req.user._id, req.query);
  res.status(200).json(new ApiResponse(200, { schedules }, 'Revision schedule fetched'));
});

const markRevised = asyncHandler(async (req, res) => {
  const schedule = await revisionService.markRevisionRevised(req.user._id, req.params.id);
  res.status(200).json(new ApiResponse(200, { schedule }, 'Topic marked as revised'));
});

const generatePlan = asyncHandler(async (req, res) => {
  const plan = await revisionService.generateStudyPlan(req.user._id, req.body);
  res.status(201).json(new ApiResponse(201, { plan }, 'Study plan generated'));
});

const getPlans = asyncHandler(async (req, res) => {
  const plans = await revisionService.listStudyPlans(req.user._id);
  res.status(200).json(new ApiResponse(200, { plans }, 'Study plans fetched'));
});

const updatePlan = asyncHandler(async (req, res) => {
  const plan = await revisionService.updateStudyPlan(req.user._id, req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { plan }, 'Study plan updated'));
});

const deletePlan = asyncHandler(async (req, res) => {
  const result = await revisionService.deleteStudyPlan(req.user._id, req.params.id);
  res.status(200).json(new ApiResponse(200, result, 'Study plan deleted'));
});

module.exports = {
  createFlashcard,
  generateFlashcards,
  getFlashcards,
  reviewFlashcard,
  deleteFlashcard,
  generateSummary,
  syncRevisions,
  getRevisions,
  markRevised,
  generatePlan,
  getPlans,
  updatePlan,
  deletePlan,
};
