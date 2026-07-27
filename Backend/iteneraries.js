const express = require('express');
const router = express.Router();
const { createItinerary, getItineraries } = require('../controllers/itineraryController');
const { requireAuth } = require('../middleware/auth');

router.post('/', requireAuth, createItinerary);
router.get('/', requireAuth, getItineraries);

module.exports = router;