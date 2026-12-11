const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async () => {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is not configured in environment variables');
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(env.mongodbUri, {
    autoIndex: env.nodeEnv !== 'production',
  });

  if (env.nodeEnv !== 'test') {
    console.log(`MongoDB connected: ${conn.connection.host}`);
  }

  return conn;
};

module.exports = { connectDB };
