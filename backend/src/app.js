const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const authRoutes = require('./routes/auth.routes');
const subjectRoutes = require('./routes/subject.routes');
const noteRoutes = require('./routes/note.routes');
const quizRoutes = require('./routes/quiz.routes');
const ragRoutes = require('./routes/rag.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const revisionRoutes = require('./routes/revision.routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security & CORS
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/$/, '');
      const allowedOrigins = env.clientUrl
        .split(',')
        .map((u) => u.trim().replace(/\/$/, ''))
        .filter(Boolean);
      if (allowedOrigins.includes(normalizedOrigin) || env.nodeEnv === 'development') {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    statusCode: 200,
    message: 'DARSH GPT API is healthy',
    data: {
      service: 'darsh-gpt-backend',
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
    },
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/chat', ragRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/revision', revisionRoutes);

// 404 & Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
