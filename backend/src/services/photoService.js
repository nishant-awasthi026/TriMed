const sharp = require('sharp');
const storeModel = require('../models/storeModel');
const storage = require('./storageService');
const publishService = require('./publishService');
const AppError = require('../utils/AppError');
const { now } = require('../utils/time');

// size the website shows each photo at (2x for sharp phone screens)
const PHOTO_SIZES = {
  pharmacist: { width: 480, height: 480 },
  storefront: { width: 1376, height: 768 },
};

function isPhotoKind(kind) {
  return Object.keys(PHOTO_SIZES).includes(kind);
}

async function toWebp(buffer, size) {
  try {
    return await sharp(buffer)
      .rotate() // fix phone photos that are sideways
      .resize({ width: size.width, height: size.height, fit: 'cover' })
      .webp({ quality: 80 })
      .toBuffer();
  } catch (err) {
    throw new AppError(415, 'This file is not a photo we can read. Use JPG, PNG or WEBP.');
  }
}

async function savePhoto(storeId, kind, buffer) {
  const webp = await toWebp(buffer, PHOTO_SIZES[kind]);
  const fileName = `${storeId}-${kind}.webp`;

  await storage.uploadFile(fileName, webp, 'image/webp', 'public, max-age=31536000', AbortSignal.timeout(10000));

  // new version number = new url, so the cdn shows the new photo at once
  const version = Date.now();
  storeModel.setPhotoVersion(storeId, kind, version, now());
  const photo = `${storage.fileUrl(fileName)}?v=${version}`;

  const flags = storeModel.getPublishFlags(storeId);
  if (flags.details_needs_publish === 0) {
    // details not submitted yet, the photo shows after the first submit
    return { message: 'Photo saved. It shows on your website after you submit your details.', published: false, photo };
  }

  const published = await publishService.publish(storeId, 'details');
  const message = published ? 'Photo saved' : 'Photo saved. Website not updated yet.';
  return { message, published, photo };
}

module.exports = { savePhoto, isPhotoKind };
