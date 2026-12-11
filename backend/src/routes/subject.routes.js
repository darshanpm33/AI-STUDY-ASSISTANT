const express = require('express');
const subjectController = require('../controllers/subject.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate');
const {
  createSubjectSchema,
  updateSubjectSchema,
} = require('../validators/subject.validator');

const router = express.Router();

router.use(protect);

router.post('/', validate(createSubjectSchema), subjectController.createSubject);
router.get('/', subjectController.getSubjects);
router.get('/:id', subjectController.getSubject);
router.patch('/:id', validate(updateSubjectSchema), subjectController.updateSubject);
router.delete('/:id', subjectController.deleteSubject);

module.exports = router;
