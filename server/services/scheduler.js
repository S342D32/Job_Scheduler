const cron = require('node-cron');
const { queueAllJobs } = require('./jobFetcher');

// Run every 1 minute
cron.schedule('* * * * *', async () => {
  console.log(`[${new Date().toLocaleTimeString()}] Starting job fetch...`);
  await queueAllJobs();
});

console.log('⏰ Scheduler started - Running every 1 minute');
