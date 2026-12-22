const photoService = require('../services/photoService');
const AppError = require('../utils/AppError');

async function uploadPhoto(req, res) {
  const { kind } = req.params;

  if (!photoService.isPhotoKind(kind)) {
    throw new AppError(404, 'Photo type must be pharmacist or storefront');
  }
  if (!req.file) {
    throw new AppError(400, 'Send one photo in the "photo" field');
  }

  const result = await photoService.savePhoto(req.user.storeId, kind, req.file.buffer);
  res.json(result);
}

module.exports = { uploadPhoto };
