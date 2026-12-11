const express = require('express');
const noteController = require('../controllers/note.controller');
const { protect } = require('../middleware/auth.middleware');
const { uploadNoteFile } = require('../middleware/upload.middleware');
const validate = require('../middleware/validate');
const { updateNoteSchema } = require('../validators/note.validator');

const router = express.Router();

router.use(protect);

router.post('/upload', uploadNoteFile.single('file'), noteController.uploadNote);
router.get('/', noteController.getNotes);
router.get('/:id', noteController.getNote);
router.patch('/:id', validate(updateNoteSchema), noteController.updateNote);
router.delete('/:id', noteController.deleteNote);

module.exports = router;
