// backend/utils/upload.js
// Handles image uploads for markets. Files are saved to backend/uploads/
// and served statically at /uploads/<filename> (wired up in server.js).
// This replaces the old static SVG-illustration-per-market approach —
// admins now upload real photos through the admin dashboard instead.

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const marketId = req.params.id || 'market';
        cb(null, `${marketId}-${Date.now()}${ext}`);
    }
});

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function fileFilter(req, file, cb) {
    if (ALLOWED_TYPES.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only JPG, PNG, WEBP, or GIF images are allowed'));
    }
}

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
});

module.exports = { upload, UPLOAD_DIR };