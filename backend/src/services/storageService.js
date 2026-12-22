const fs = require('fs');
const path = require('path');
const config = require('../config/config');

// local = files in a folder, served at /cdn (for development)
// s3    = any S3 style bucket, like Cloudflare R2 or AWS S3 (for production)

let s3Client = null;

function getS3Client() {
  if (!s3Client) {
    const { S3Client } = require('@aws-sdk/client-s3');
    s3Client = new S3Client({
      region: config.storage.region,
      endpoint: config.storage.endpoint,
      credentials: {
        accessKeyId: config.storage.accessKeyId,
        secretAccessKey: config.storage.secretAccessKey,
      },
    });
  }
  return s3Client;
}

// signal = AbortSignal, so a stuck upload is cancelled after a time limit
async function uploadFile(fileName, body, contentType, cacheControl, signal) {
  if (config.storage.driver === 's3') {
    const { PutObjectCommand } = require('@aws-sdk/client-s3');
    const command = new PutObjectCommand({
      Bucket: config.storage.bucket,
      Key: fileName,
      Body: body,
      ContentType: contentType,
      CacheControl: cacheControl,
    });
    await getS3Client().send(command, { abortSignal: signal });
    return;
  }

  await fs.promises.mkdir(config.storage.localDir, { recursive: true });
  await fs.promises.writeFile(path.join(config.storage.localDir, fileName), body, { signal });
}

function fileUrl(fileName) {
  return `${config.cdnUrl}/${fileName}`;
}

module.exports = { uploadFile, fileUrl };
