const mongoose = require('mongoose');

const importLogSchema = new mongoose.Schema({
  fileName: { type: String, required: true }, // API URL
  timestamp: { type: Date, default: Date.now },
  totalFetched: Number,
  totalImported: Number,
  newJobs: Number,
  updatedJobs: Number,
  failedJobs: Number,
  errors: [{ jobId: String, reason: String }]
});

module.exports = mongoose.model('ImportLog', importLogSchema);
