const fs = require('fs');
const path = require('path');

const deleteImage = (filename) => {
  if (!filename) return Promise.resolve();
  
  return new Promise((resolve, reject) => {
    const filepath = path.join(__dirname, '../../uploads/products', filename);
    
    fs.unlink(filepath, (err) => {
      if (err) {
        if (err.code === 'ENOENT') {
          resolve(); // File doesn't exist, no error
        } else {
          reject(err);
        }
      } else {
        resolve();
      }
    });
  });
};

const deleteMultipleImages = async (filenames) => {
  if (!Array.isArray(filenames) || filenames.length === 0) {
    return Promise.resolve();
  }
  
  try {
    await Promise.all(filenames.map(filename => deleteImage(filename)));
  } catch (error) {
    console.error('Error deleting multiple images:', error);
  }
};

module.exports = { deleteImage, deleteMultipleImages };