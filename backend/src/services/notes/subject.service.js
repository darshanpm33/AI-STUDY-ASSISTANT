const Subject = require('../../models/Subject');
const Note = require('../../models/Note');
const DocumentChunk = require('../../models/DocumentChunk');
const ApiError = require('../../utils/ApiError');

const createSubject = async (userId, { name, description = '', color = '#7c3aed' }) => {
  const existing = await Subject.findOne({ userId, name: name.trim() });
  if (existing) {
    throw new ApiError(409, 'You already have a subject with this name');
  }

  return Subject.create({ userId, name: name.trim(), description, color });
};

const listSubjects = async (userId) => {
  const subjects = await Subject.find({ userId }).sort({ createdAt: -1 }).lean();
  const counts = await Note.aggregate([
    { $match: { userId } },
    { $group: { _id: '$subjectId', noteCount: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.noteCount]));
  return subjects.map((s) => ({
    ...s,
    noteCount: countMap.get(String(s._id)) || 0,
  }));
};

const getSubjectById = async (userId, subjectId) => {
  const subject = await Subject.findOne({ _id: subjectId, userId });
  if (!subject) {
    throw new ApiError(404, 'Subject not found');
  }
  return subject;
};

const updateSubject = async (userId, subjectId, updates) => {
  if (updates.name) {
    const duplicate = await Subject.findOne({
      userId,
      name: updates.name.trim(),
      _id: { $ne: subjectId },
    });
    if (duplicate) {
      throw new ApiError(409, 'You already have another subject with this name');
    }
  }

  const subject = await Subject.findOneAndUpdate(
    { _id: subjectId, userId },
    updates,
    { new: true, runValidators: true }
  );

  if (!subject) {
    throw new ApiError(404, 'Subject not found');
  }

  return subject;
};

const deleteSubject = async (userId, subjectId, onNoteCleanup) => {
  const subject = await Subject.findOne({ _id: subjectId, userId });
  if (!subject) {
    throw new ApiError(404, 'Subject not found');
  }

  const notes = await Note.find({ userId, subjectId }).select('_id');
  if (onNoteCleanup && notes.length > 0) {
    for (const note of notes) {
      await onNoteCleanup(userId, note._id);
    }
  }

  await DocumentChunk.deleteMany({ userId, subjectId });
  await Note.deleteMany({ userId, subjectId });
  await Subject.deleteOne({ _id: subjectId, userId });

  return { deletedSubjectId: subjectId, deletedNotesCount: notes.length };
};

module.exports = {
  createSubject,
  listSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
};
