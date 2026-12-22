require('dotenv').config({ quiet: true });
const path = require('path');

const BACKEND_ROOT = path.join(__dirname, '..', '..');
const PROJECT_ROOT = path.join(BACKEND_ROOT, '..');

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is missing in .env`);
  }
  return value;
}

// relative paths in .env are relative to the backend folder
function folder(envName, defaultPath) {
  const value = process.env[envName];
  return value ? path.resolve(BACKEND_ROOT, value) : defaultPath;
}

const config = {
  port: Number(process.env.PORT) || 4000,
  isProduction: process.env.NODE_ENV === 'production',
  trustProxy: process.env.TRUST_PROXY === 'true',

  jwtSecret: required('JWT_SECRET'),
  adminKey: required('ADMIN_KEY'),

  siteUrl: process.env.SITE_URL || 'http://localhost:4000',
  cdnUrl: process.env.CDN_URL || 'http://localhost:4000/cdn',

  dbPath: folder('DB_PATH', path.join(PROJECT_ROOT, 'database', 'data', 'medsite.db')),
  schemaPath: path.join(PROJECT_ROOT, 'database', 'schema.sql'),
  // shop website template (one for every shop)
  templateDir: folder('TEMPLATE_DIR', path.join(PROJECT_ROOT, 'frontend', 'site', 'dist')),
  // landing page + shop owner dashboard
  appDir: folder('APP_DIR', path.join(PROJECT_ROOT, 'frontend', 'admin', 'dist')),

  storage: {
    driver: process.env.STORAGE_DRIVER || 'local', // local or s3
    localDir: folder('STORAGE_LOCAL_DIR', path.join(BACKEND_ROOT, 'cdn-local')),
    bucket: process.env.S3_BUCKET,
    endpoint: process.env.S3_ENDPOINT,
    region: process.env.S3_REGION || 'auto',
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  },
};

module.exports = config;
