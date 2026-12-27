const validator = require('validator');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanText(str = '', maxLen = 500) {
  return validator.trim(String(str || '')).slice(0, maxLen);
}

function slugify(str = '') {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function isValidEmail(email = '') {
  return validator.isEmail(String(email || '').trim());
}

function isStrongPassword(pw = '') {
  return typeof pw === 'string' && pw.length >= 6 && pw.length <= 128;
}

module.exports = { escapeHtml, cleanText, slugify, isValidEmail, isStrongPassword };
