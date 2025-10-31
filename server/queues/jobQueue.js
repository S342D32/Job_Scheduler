const Queue = require('bull');

// Single shared queue instance
const jobQueue = new Queue('job-processing', {
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000
    },
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: false
  }
});

// Global queue event handlers
jobQueue.on('error', (error) => {
  console.error('❌ Queue error:', error.message);
});

jobQueue.on('waiting', (jobId) => {
  console.log(`⏳ Job ${jobId} is waiting`);
});

jobQueue.on('active', (job) => {
  console.log(`⚙️  Job ${job.id} started processing: ${job.data.apiUrl}`);
});

jobQueue.on('completed', (job, result) => {
  console.log(`✅ Job ${job.id} completed`);
});

jobQueue.on('failed', (job, err) => {
  console.error(`❌ Job ${job.id} failed:`, err.message);
});

console.log('📦 Job queue created');

module.exports = jobQueue;
