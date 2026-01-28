const mongoose = require('mongoose');

const validateObjectId = (id, res, resourceName = 'Resource') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({
      success: false,
      message: `Invalid ${resourceName} ID format`
    });
    return false;
  }
  return true;
};

const validateMultipleObjectIds = (ids, res) => {
  for (const [key, id] of Object.entries(ids)) {
    if (id && !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: `Invalid ${key} ID format`
      });
      return false;
    }
  }
  return true;
};

module.exports = { validateObjectId, validateMultipleObjectIds };