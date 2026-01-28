const fs = require('fs');
const path = require('path');

const deleteImage = (filename) => {
  if (!filename) return;
  
  const filepath = path.join(__dirname, '../../uploads/products', filename);
  
  fs.unlink(filepath, (err) => {
    if (err) {
      console.error('Error deleting image:', err);
    }
  });
};

const deleteMultipleImages = (filenames) => {
  if (!Array.isArray(filenames)) return;
  
  filenames.forEach(filename => {
    deleteImage(filename);
  });
};

module.exports = { deleteImage, deleteMultipleImages };