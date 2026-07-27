// controllers/marketController.js
const { readDB } = require('../utils/dataAccess');

// GET /destinations - Search destinations (markets & supermarkets)
// Query params: q (text search), neighborhood, type, tag, price_range, minRating
function searchMarkets(req, res) {
    const { q, neighborhood, type, tag, price_range, minRating } = req.query;
    const db = readDB();
    let results = db.markets;

    if (q) {
        const needle = q.toLowerCase();
        results = results.filter(m =>
            m.name.toLowerCase().includes(needle) ||
            m.description.toLowerCase().includes(needle) ||
            m.tags.some(t => t.toLowerCase().includes(needle))
        );
    }
    if (neighborhood) {
        const needle = neighborhood.toLowerCase();
        results = results.filter(m => m.neighborhood.toLowerCase().includes(needle));
    }
    if (type) {
        results = results.filter(m => m.type === type);
    }
    if (tag) {
        results = results.filter(m => m.tags.includes(tag));
    }
    if (price_range) {
        results = results.filter(m => m.price_range === price_range);
    }
    if (minRating) {
        results = results.filter(m => m.rating >= parseFloat(minRating));
    }

    // Default sort: highest rated / most popular first
    results = [...results].sort((a, b) => b.popularity_score - a.popularity_score);

    return res.status(200).json({ count: results.length, results });
}

// GET /destinations/:id - Get a single market/supermarket
function getMarketById(req, res) {
    const db = readDB();
    const market = db.markets.find(m => m.id === req.params.id);
    if (!market) {
        return res.status(404).json({ error: 'Market not found' });
    }
    return res.status(200).json(market);
}

module.exports = { searchMarkets, getMarketById };