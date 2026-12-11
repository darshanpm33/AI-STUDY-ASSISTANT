const express = require('express');
const ragController = require('../controllers/rag.controller');
const { protect } = require('../middleware/auth.middleware');
const { aiRateLimit } = require('../middleware/aiRateLimit.middleware');
const validate = require('../middleware/validate');
const { createConversationSchema, askQuestionSchema } = require('../validators/rag.validator');

const router = express.Router();

router.use(protect);

router.get('/conversations', ragController.getConversations);
router.post('/conversations', validate(createConversationSchema), ragController.createConversation);
router.get('/conversations/:id/messages', ragController.getMessages);
router.delete('/conversations/:id', ragController.deleteConversation);
router.post('/ask', aiRateLimit, validate(askQuestionSchema), ragController.ask);

module.exports = router;
