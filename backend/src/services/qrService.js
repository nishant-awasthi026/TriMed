const QRCode = require('qrcode');
const config = require('../config/config');
const storeModel = require('../models/storeModel');
const storage = require('./storageService');
const { now } = require('../utils/time');

function siteLink(storeId) {
  return `${config.siteUrl}/${storeId}`;
}

function qrFileName(storeId) {
  return `${storeId}-qr.png`;
}

// made once when the store is created, the link never changes
async function createQr(storeId) {
  const png = await QRCode.toBuffer(siteLink(storeId), {
    type: 'png',
    width: 1024,
    margin: 2,
    errorCorrectionLevel: 'M',
  });

  await storage.uploadFile(
    qrFileName(storeId),
    png,
    'image/png',
    'public, max-age=31536000',
    AbortSignal.timeout(10000)
  );
  storeModel.markQrCreated(storeId, now());
}

function getQrUrls(storeId) {
  return {
    qr: storage.fileUrl(qrFileName(storeId)),
    link: siteLink(storeId),
  };
}

// for tab 3. makes the qr only if it was never made (upload failed earlier)
async function getQr(storeId) {
  if (!storeModel.getQrCreatedAt(storeId)) {
    await createQr(storeId);
  }
  return getQrUrls(storeId);
}

module.exports = { createQr, getQr, getQrUrls };
