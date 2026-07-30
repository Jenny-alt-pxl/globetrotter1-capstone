const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { getRecommendations } = require('../controllers/recommendationController');
const { JWT_SECRET } = require('../middleware/auth');

function optionalAuth(req, res, next) {
  const header = req.headers['authorization'];
  if (header && header.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.split(' ')[1], JWT_SECRET);
    } catch (err) {
    }
  }
  next();
}

router.get('/', optionalAuth, getRecommendations);

module.exports = router;
