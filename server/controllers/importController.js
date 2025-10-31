const ImportLog = require('../models/ImportLog');
const { queueAllJobs } = require('../services/jobFetcher');

exports.getImportHistory = async (req, res) => {
  try {
    const logs = await ImportLog.find().sort({ timestamp: -1 }).limit(50);
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.triggerImport = async (req, res) => {
  try {
    await queueAllJobs();
    res.json({ success: true, message: 'Import jobs queued' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
