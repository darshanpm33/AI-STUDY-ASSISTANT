const multer = require('multer');
const path = require('path');
const ApiError = require('../utils/ApiError');

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'text/plain']);
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt']);

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isMimeValid = ALLOWED_MIME_TYPES.has(file.mimetype);
  const isExtValid = ALLOWED_EXTENSIONS.has(ext);

  if (!isMimeValid || !isExtValid) {
    return cb(new ApiError(400, 'Only PDF (.pdf) and plain text (.txt) files are allowed'));
  }

  return cb(null, true);
};

const uploadNoteFile = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

module.exports = { uploadNoteFile, MAX_FILE_SIZE_BYTES };
