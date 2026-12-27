const path = require('path');
require('dotenv').config();

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const PORT = parseInt(process.env.PORT, 10) || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PROD = NODE_ENV === 'production';

const rawSiteUrl = process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;

module.exports = {
  PORT,
  HOST: process.env.HOST || '0.0.0.0',
  NODE_ENV,
  IS_PROD,
  SITE_URL: rawSiteUrl.replace(/\/+$/, ''),
  SESSION_SECRET: process.env.SESSION_SECRET || 'av-aesthetic-ventures-dev-secret-change-in-prod',
  COOKIE_SECURE: process.env.COOKIE_SECURE !== undefined
    ? process.env.COOKIE_SECURE === 'true'
    : IS_PROD,
  DB_PATH: path.resolve(ROOT_DIR, process.env.DB_PATH || './data/av_store.db'),
  UPLOAD_DIR: path.resolve(ROOT_DIR, process.env.UPLOAD_DIR || './uploads'),
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@gmail.com',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'admin@123',
  ADMIN_NAME: process.env.ADMIN_NAME || 'AV Administrator',
  GA4_MEASUREMENT_ID: process.env.GA4_MEASUREMENT_ID || '',
  GSC_VERIFICATION: process.env.GSC_VERIFICATION || '',
  BING_VERIFICATION: process.env.BING_VERIFICATION || '',
  ROOT_DIR
};
