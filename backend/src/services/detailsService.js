const storeModel = require('../models/storeModel');
const publishService = require('./publishService');
const storage = require('./storageService');
const { now } = require('../utils/time');

function photoUrl(storeId, kind, version) {
  if (!version) {
    return null;
  }
  return `${storage.fileUrl(`${storeId}-${kind}.webp`)}?v=${version}`;
}

// database row -> the same shape the form sends
function rowToDetails(row) {
  return {
    name: { en: row.name_en, hi: row.name_hi },
    licenceNo: row.licence_no,
    licenceHolder: { en: row.licence_holder_en, hi: row.licence_holder_hi },
    address: { en: row.address_en, hi: row.address_hi },
    area: { en: row.area_en, hi: row.area_hi },
    landmark: row.landmark_en ? { en: row.landmark_en, hi: row.landmark_hi } : null,
    city: row.city,
    pincode: row.pincode,
    pharmacist: {
      name: { en: row.pharmacist_name_en, hi: row.pharmacist_name_hi },
      regNo: row.pharmacist_reg_no,
    },
    phone: row.phone,
    whatsapp: row.whatsapp,
    email: row.email,
    mapUrl: row.map_url,
    rating: row.rating_score === null ? null : { score: row.rating_score, reviews: row.rating_reviews },
    hours: JSON.parse(row.hours),
    emergencyUntil: row.emergency_until,
  };
}

function getDetails(storeId) {
  const row = storeModel.getDetails(storeId);
  const submitted = row.name_en !== null;

  return {
    details: submitted ? rowToDetails(row) : null,
    photos: {
      pharmacist: photoUrl(storeId, 'pharmacist', row.pharmacist_photo_v),
      storefront: photoUrl(storeId, 'storefront', row.storefront_photo_v),
    },
    updatedAt: row.details_updated_at,
    needsPublish: row.details_needs_publish === 1,
  };
}

// save first, then build the file from the db and upload it
async function saveDetails(storeId, details) {
  const time = now();
  storeModel.saveDetails(storeId, details, time);

  const published = await publishService.publish(storeId, 'details');

  return {
    message: published ? 'submitted' : 'Saved. Website not updated yet.',
    published,
    updatedAt: time,
  };
}

module.exports = { getDetails, saveDetails };
