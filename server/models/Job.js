const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  jobId: { type: String, unique: true, required: true, index: true },
  title: { type: String, required: true },
  company: { type: String, default: 'Unknown' },
  location: { type: String, default: 'Remote' },
  description: { type: String, default: '' },
  category: { type: String, default: 'General' },
  jobType: { type: String, default: 'Full-time' },
  url: { type: String },
  publishedDate: { type: Date, default: Date.now },
  sourceUrl: { type: String, required: true }
}, { 
  timestamps: true,
  collection: 'jobs'
});

// Index for faster queries
jobSchema.index({ sourceUrl: 1 });
jobSchema.index({ publishedDate: -1 });
jobSchema.index({ company: 1 });

module.exports = mongoose.model('Job', jobSchema);
