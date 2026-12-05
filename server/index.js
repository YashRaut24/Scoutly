// server/index.js
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production.');
  }
  process.env.JWT_SECRET = 'scoutly_jwt_secret_key';
}

if (process.env.NODE_ENV === 'production' && !process.env.MONGO_URI) {
  throw new Error('MONGO_URI must be set in production.');
}

const authRoutes = require('./routes/auth');
const historyRoutes = require('./routes/history');
const scheduleRoutes = require('./routes/schedules');
const { initCronRunner } = require('./services/cronRunner');
const botHistoryRoutes = require('./routes/botHistory');

const app = express();
const allowedOrigins = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173,http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get('/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'unavailable',
    database: databaseConnected ? 'connected' : 'disconnected'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/public', require('./routes/public'));
app.use('/api/schedules', scheduleRoutes);
app.use('/api/bot', botHistoryRoutes);

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/scoutly';
const PORT = process.env.PORT || 5000;

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB.');
    // Initialize background cron runner once database connection succeeds
    initCronRunner();
    app.listen(PORT, () => console.log(`[EXPRESS] Running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err);
    process.exitCode = 1;
  });