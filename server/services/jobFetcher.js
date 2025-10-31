const axios = require('axios');
const { parseXMLtoJSON } = require('../utils/xmlParser');
const jobQueue = require('../queues/jobQueue'); // Import shared queue

const API_SOURCES = [
  'https://jobicy.com/?feed=job_feed',
  'https://jobicy.com/?feed=job_feed&job_categories=data-science',
  'https://jobicy.com/?feed=job_feed&job_categories=programming',
  'https://jobicy.com/?feed=job_feed&job_categories=marketing',
  'https://jobicy.com/?feed=job_feed&job_categories=design',
  'https://jobicy.com/?feed=job_feed&job_categories=writing',
  'https://jobicy.com/?feed=job_feed&job_categories=customer-support',
  'https://jobicy.com/?feed=job_feed&job_categories=legal',
  'https://jobicy.com/?feed=job_feed&job_categories=finance',
];

async function fetchJobsFromAPI(apiUrl) {
  try {
    console.log(`🌐 Fetching: ${apiUrl}`);
    const response = await axios.get(apiUrl, { 
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    const jsonData = await parseXMLtoJSON(response.data);
    return { success: true, data: jsonData, source: apiUrl };
  } catch (error) {
    console.error(`❌ Fetch error for ${apiUrl}:`, error.message);
    return { success: false, error: error.message, source: apiUrl };
  }
}

async function queueAllJobs() {
  console.log(`\n📥 Queueing ${API_SOURCES.length} job sources...`);
  
  let queued = 0;
  for (const apiUrl of API_SOURCES) {
    try {
      await jobQueue.add('fetch-jobs', { apiUrl }, {
        jobId: `job-${Date.now()}-${apiUrl}`, // Unique job ID
        removeOnComplete: true,
        timeout: 60000 // 60 second timeout
      });
      queued++;
      console.log(`✅ Queued: ${apiUrl}`);
    } catch (error) {
      console.error(`❌ Failed to queue ${apiUrl}:`, error.message);
    }
  }
  
  console.log(`📊 Total queued: ${queued}/${API_SOURCES.length}\n`);
  return { queued };
}

module.exports = { fetchJobsFromAPI, queueAllJobs, jobQueue };
