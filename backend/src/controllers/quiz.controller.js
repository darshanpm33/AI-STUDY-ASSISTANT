const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const quizService = require('../services/quiz/quiz.service');
const redisService = require('../services/redis/redis.service');

const generateQuiz = asyncHandler(async (req, res) => {
  const quiz = await quizService.generateQuiz(req.user._id, req.body);
  res.status(201).json(new ApiResponse(201, { quiz }, 'Quiz generated successfully'));
});

const getQuizzes = asyncHandler(async (req, res) => {
  const quizzes = await quizService.listQuizzes(req.user._id, req.query);
  res.status(200).json(new ApiResponse(200, { quizzes }, 'Quizzes fetched'));
});

const getQuiz = asyncHandler(async (req, res) => {
  const quiz = await quizService.getQuizForTaking(req.user._id, req.params.id);
  res.status(200).json(new ApiResponse(200, { quiz }, 'Quiz fetched'));
});

const submitQuiz = asyncHandler(async (req, res) => {
  const result = await quizService.submitQuiz(req.user._id, req.params.id, req.body);
  await redisService.delCache(`dashboard:${req.user._id}`);
  res.status(201).json(new ApiResponse(201, result, 'Quiz submitted and graded'));
});

const getAttempts = asyncHandler(async (req, res) => {
  const attempts = await quizService.listAttempts(req.user._id, req.query);
  res.status(200).json(new ApiResponse(200, { attempts }, 'Quiz attempts fetched'));
});

module.exports = {
  generateQuiz,
  getQuizzes,
  getQuiz,
  submitQuiz,
  getAttempts,
};
