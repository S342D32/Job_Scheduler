require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');

const app = express();

// CORS
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

app.use(express.json());

// Connect to MongoDB
connectDB();

// Import worker AFTER DB connection (important!)
require('./workers/jobProcessor');

// Import scheduler AFTER worker
require('./services/scheduler');

// Routes
const importController = require('./controllers/importController');
app.get('/api/import-logs', importController.getImportHistory);
app.post('/api/trigger-import', importController.triggerImport);

// Get queue stats
app.get('/api/queue-stats', async (req, res) => {
  try {
    const jobQueue = require('./queues/jobQueue');
    const waiting = await jobQueue.getWaitingCount();
    const active = await jobQueue.getActiveCount();
    const completed = await jobQueue.getCompletedCount();
    const failed = await jobQueue.getFailedCount();
    
    res.json({
      success: true,
      stats: { waiting, active, completed, failed }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK',
    mongodb: require('mongoose').connection.readyState === 1 ? 'Connected' : 'Disconnected',
    redis: 'Connected',
    timestamp: new Date().toISOString()
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ success: false, error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Health: http://localhost:${PORT}/health`);
  console.log(`📊 Queue Stats: http://localhost:${PORT}/api/queue-stats`);
});
