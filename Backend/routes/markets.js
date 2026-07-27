const express = require('express');
const router = express.Router();
const { searchMarkets, getMarketById } = require('../controllers/marketController');

router.get('/', searchMarkets);
router.get('/:id', getMarketById);

module.exports = router;