// controllers/itineraryController.js
const { v4: uuidv4 } = require('uuid');
const { readDB, writeDB } = require('../utils/dataAccess');

// POST /itineraries - Create a new shopping itinerary (e.g. a market-hopping trip)
async function createItinerary(req, res) {
    const { title, market_ids, planned_date, notes } = req.body;

    if (!title || !Array.isArray(market_ids) || market_ids.length === 0) {
        return res.status(400).json({ error: 'title and a non-empty market_ids array are required' });
    }

    const db = readDB();

    // Validate all referenced markets exist
    const invalidIds = market_ids.filter(id => !db.markets.some(m => m.id === id));
    if (invalidIds.length) {
        return res.status(400).json({ error: `Unknown market id(s): ${invalidIds.join(', ')}` });
    }

    const itinerary = {
        id: uuidv4(),
        user_id: req.user.id,
        title,
        market_ids,
        planned_date: planned_date || null,
        notes: notes || '',
        created_at: new Date().toISOString()
    };

    db.itineraries.push(itinerary);

    // Mark these markets as "visited/planned" for this user, feeding back into recommendations
    const user = db.users.find(u => u.id === req.user.id);
    if (user) {
        const newlyVisited = market_ids.filter(id => !user.visited_market_ids.includes(id));
        user.visited_market_ids.push(...newlyVisited);
    }

    await writeDB(db);

    return res.status(201).json({ message: 'Itinerary created', itinerary });
}

// GET /itineraries - Get the authenticated user's itineraries (with resolved market details)
function getItineraries(req, res) {
    const db = readDB();
    const mine = db.itineraries.filter(it => it.user_id === req.user.id);

    const enriched = mine.map(it => ({
        ...it,
        markets: it.market_ids.map(id => db.markets.find(m => m.id === id)).filter(Boolean)
    }));

    return res.status(200).json({ count: enriched.length, results: enriched });
}

module.exports = { createItinerary, getItineraries };