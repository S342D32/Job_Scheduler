const jobQueue = require('../queues/jobQueue');
const Job = require('../models/Job');
const ImportLog = require('../models/ImportLog');
const { fetchJobsFromAPI } = require('../services/jobFetcher');

console.log('👷 Starting worker processor...');

// Helper function to sanitize MongoDB field names
function sanitizeFieldName(name) {
  if (typeof name !== 'string') return name;
  // Remove $ and . characters that MongoDB doesn't allow
  return name.replace(/\$/g, '_dollar_').replace(/\./g, '_dot_');
}

// Helper function to clean object keys recursively
function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  
  const cleaned = {};
  for (const [key, value] of Object.entries(obj)) {
    const cleanKey = sanitizeFieldName(key);
    cleaned[cleanKey] = sanitizeObject(value);
  }
  return cleaned;
}

// Helper to extract job data safely
function extractJobData(jobData) {
  // Sanitize the entire object first
  const cleaned = sanitizeObject(jobData);
  
  return {
    jobId: cleaned.guid || cleaned.link || `job-${Date.now()}-${Math.random()}`,
    title: cleaned.title || 'No Title',
    company: cleaned.company || cleaned['dc_creator'] || cleaned.dc_creator || 'Unknown',
    location: cleaned.location || 'Remote',
    description: (cleaned.description || cleaned['content_encoded'] || cleaned.summary || '').substring(0, 5000), // Limit length
    url: cleaned.link || '',
    publishedDate: cleaned.pubDate ? new Date(cleaned.pubDate) : new Date(),
    category: cleaned.category || 'General',
    jobType: cleaned.jobType || 'Full-time'
  };
}

// Process jobs with 3 concurrent workers
jobQueue.process('fetch-jobs', 3, async (job) => {
  const { apiUrl } = job.data;
  
  console.log(`\n🔄 [Worker] Processing: ${apiUrl}`);
  
  const stats = {
    fileName: apiUrl,
    totalFetched: 0,
    newJobs: 0,
    updatedJobs: 0,
    failedJobs: 0,
    errorList: []
  };

  try {
    const result = await fetchJobsFromAPI(apiUrl);
    
    if (!result.success) {
      throw new Error(result.error);
    }

    const jobs = result.data?.rss?.channel?.item || [];
    const jobsArray = Array.isArray(jobs) ? jobs : [jobs];
    stats.totalFetched = jobsArray.length;

    console.log(`📦 Found ${jobsArray.length} jobs from ${apiUrl}`);

    if (jobsArray.length === 0) {
      await ImportLog.create(stats);
      return stats;
    }

    for (let i = 0; i < jobsArray.length; i++) {
      const jobData = jobsArray[i];
      
      // Update progress
      const progress = Math.round((i / jobsArray.length) * 100);
      job.progress(progress);
      
      try {
        const cleanData = extractJobData(jobData);
        
        const existingJob = await Job.findOne({ jobId: cleanData.jobId });

        if (existingJob) {
          await Job.updateOne(
            { jobId: cleanData.jobId }, 
            { 
              $set: {
                title: cleanData.title,
                company: cleanData.company,
                location: cleanData.location,
                description: cleanData.description,
                url: cleanData.url,
                category: cleanData.category,
                jobType: cleanData.jobType,
                publishedDate: cleanData.publishedDate,
                sourceUrl: apiUrl,
                updatedAt: new Date()
              }
            }
          );
          stats.updatedJobs++;
        } else {
          await Job.create({
            ...cleanData,
            sourceUrl: apiUrl
          });
          stats.newJobs++;
        }
      } catch (err) {
        console.error(`❌ Error processing individual job:`, err.message);
        stats.failedJobs++;
        stats.errorList.push({ 
          jobId: jobData.guid || 'unknown', 
          reason: err.message 
        });
      }
    }

    stats.totalImported = stats.newJobs + stats.updatedJobs;
    await ImportLog.create(stats);
    
    console.log(`✅ Completed ${apiUrl}: ${stats.newJobs} new, ${stats.updatedJobs} updated, ${stats.failedJobs} failed`);
    
    return stats;
    
  } catch (error) {
    console.error(`❌ Error processing ${apiUrl}:`, error.message);
    stats.failedJobs = stats.totalFetched || 0;
    stats.errorList.push({ reason: error.message });
    
    await ImportLog.create(stats);
    throw error;
  }
});

console.log('✅ Worker ready and listening for jobs on queue: job-processing');

module.exports = jobQueue;
