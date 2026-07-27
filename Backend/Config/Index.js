// backend/config/index.js
// Central place for environment-driven configuration, so PORT and
// JWT_SECRET aren't scattered/duplicated across server.js and middleware/.

const path = require('path');

// Load .env from the project root (two levels up from backend/config/)
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

module.exports = {
    PORT: process.env.PORT || 4000,
    JWT_SECRET: process.env.JWT_SECRET || 'globetrotter-yaounde-dev-secret',
    JWT_EXPIRES_IN: '7d'
};