const { readDB } = require('../utils/dataAccess');

function scoreMarket(market, user) {
  let score = 0;
  const reasons = [];
  if (user && user.preferences && user.preferences.length) {
    const overlap = market.tags.filter(t => user.preferences.includes(t));
    if (overlap.length) {
      score += overlap.length * 20;
      reasons.push(`matches your interests: ${overlap.join(', ')}`);
    }
  }
  score += market.popularity_score * 0.4;
  score += market.rating * 5;
  if (user && user.visited_market_ids && !user.visited_market_ids.includes(market.id)) {
    score += 5;
  }
  return { score: Math.round(score * 10) / 10, reasons };
}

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
      return { ...market, recommendation_score: score, why: reasons };
    })
    .sort((a, b) => b.recommendation_score - a.recommendation_score)
    .slice(0, limit);
  return res.status(200).json({
    personalized: !!user,
    based_on: user ? { preferences: user.preferences, visited: user.visited_market_ids } : 'trending in Yaounde',
    count: ranked.length,
    results: ranked
  });
}

module.exports = { getRecommendations, scoreMarket };
