const express = require('express');
const revisionController = require('../controllers/revision.controller');
const { protect } = require('../middleware/auth.middleware');
const { aiRateLimit } = require('../middleware/aiRateLimit.middleware');
const validate = require('../middleware/validate');
const {
  createFlashcardSchema,
  generateFlashcardsSchema,
  reviewFlashcardSchema,
  generateSummarySchema,
  generateStudyPlanSchema,
  updateStudyPlanSchema,
} = require('../validators/revision.validator');

const router = express.Router();
router.use(protect);

// Flashcards
router.get('/flashcards', revisionController.getFlashcards);
router.post('/flashcards', validate(createFlashcardSchema), revisionController.createFlashcard);
router.post('/flashcards/generate', aiRateLimit, validate(generateFlashcardsSchema), revisionController.generateFlashcards);
router.patch('/flashcards/:id/review', validate(reviewFlashcardSchema), revisionController.reviewFlashcard);
router.delete('/flashcards/:id', revisionController.deleteFlashcard);

// Revision summaries & schedules
router.post('/summary', aiRateLimit, validate(generateSummarySchema), revisionController.generateSummary);
router.post('/schedules/sync', revisionController.syncRevisions);
router.get('/schedules', revisionController.getRevisions);
router.patch('/schedules/:id/revise', revisionController.markRevised);

// Study plans
router.get('/study-plans', revisionController.getPlans);
router.post('/study-plans/generate', aiRateLimit, validate(generateStudyPlanSchema), revisionController.generatePlan);
router.patch('/study-plans/:id', validate(updateStudyPlanSchema), revisionController.updatePlan);
router.delete('/study-plans/:id', revisionController.deletePlan);

module.exports = router;
