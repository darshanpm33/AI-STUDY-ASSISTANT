const express = require('express');
const quizController = require('../controllers/quiz.controller');
const { protect } = require('../middleware/auth.middleware');
const { aiRateLimit } = require('../middleware/aiRateLimit.middleware');
const validate = require('../middleware/validate');
const { generateQuizSchema, submitQuizSchema } = require('../validators/quiz.validator');

const router = express.Router();

router.use(protect);

router.post('/generate', aiRateLimit, validate(generateQuizSchema), quizController.generateQuiz);
router.get('/attempts', quizController.getAttempts);
router.get('/', quizController.getQuizzes);
router.get('/:id', quizController.getQuiz);
router.post('/:id/submit', validate(submitQuizSchema), quizController.submitQuiz);

module.exports = router;
