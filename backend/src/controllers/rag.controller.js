const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ragChatService = require('../services/rag/ragChat.service');

const getConversations = asyncHandler(async (req, res) => {
  const conversations = await ragChatService.listConversations(req.user._id);
  res.status(200).json(new ApiResponse(200, { conversations }, 'Conversations fetched'));
});

const createConversation = asyncHandler(async (req, res) => {
  const conversation = await ragChatService.createConversation(req.user._id, req.body);
  res.status(201).json(new ApiResponse(201, { conversation }, 'Conversation created'));
});

const getMessages = asyncHandler(async (req, res) => {
  const data = await ragChatService.getConversationMessages(req.user._id, req.params.id);
  res.status(200).json(new ApiResponse(200, data, 'Messages fetched'));
});

const deleteConversation = asyncHandler(async (req, res) => {
  const result = await ragChatService.deleteConversation(req.user._id, req.params.id);
  res.status(200).json(new ApiResponse(200, result, 'Conversation deleted'));
});

const ask = asyncHandler(async (req, res) => {
  const result = await ragChatService.askQuestion(req.user._id, req.body);
  res.status(200).json(new ApiResponse(200, result, 'Answer generated'));
});

module.exports = {
  getConversations,
  createConversation,
  getMessages,
  deleteConversation,
  ask,
};
