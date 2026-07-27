// controllers/recommendationController.js
// Business Logic: "Algorithms for recommendations, trip planning, and user
// preferences" (per course spec). This is intentionally simple in Phase 1 -
// a transparent scoring function - since the goal here is a working
// monolith, not a state-of-the-art recommender.

const { readDB } = require('../utils/dataAccess');

function scoreMarket(market, user) {
    let score = 0;
    const reasons = [];

    // 1) Tag overlap with user preferences (heaviest weight)
    if (user && user.preferences && user.preferences.length) {
        const overlap = market.tags.filter(t => user.preferences.includes(t));
        if (overlap.length) {
            score += overlap.length * 20;
            reasons.push(`matches your interests: ${overlap.join(', ')}`);
        }
    }

    // 2) Popularity / rating (helps cold-start users with no preferences yet)
    score += market.popularity_score * 0.4;
    score += market.rating * 5;

    // 3) Small boost for markets already visited by the user's friends/self is a
    // Phase 4+ feature (needs sharing); in Phase 1 we boost markets NOT yet
    // visited, to encourage discovery.
    if (user && user.visited_market_ids && !user.visited_market_ids.includes(market.id)) {
        score += 5;
    }

    return { score: Math.round(score * 10) / 10, reasons };
}

// GET /recommendations - Get personalized recommendations.
// If the request is authenticated, personalize using the user's saved
// preferences + visit history. If not, fall back to "trending in Yaoundé".
function getRecommendations(req, res) {
    const db = readDB();
    const limit = parseInt(req.query.limit, 10) || 5;

    let user = null;
    if (req.user) {
        user = db.users.find(u => u.id === req.user.id);
    }

    const ranked = db.markets
        .map(market => {
            const { score, reasons } = scoreMarket(market, user);
            return {...market, recommendation_score: score, why: reasons };
        })
        .sort((a, b) => b.recommendation_score - a.recommendation_score)
        .slice(0, limit);

    return res.status(200).json({
        personalized: !!user,
        based_on: user ? { preferences: user.preferences, visited: user.visited_market_ids } : 'trending in Yaoundé',
        count: ranked.length,
        results: ranked
    });
}

module.exports = { getRecommendations, scoreMarket };