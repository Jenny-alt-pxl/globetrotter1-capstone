// test/unit/recommendationController.test.js
// Unit tests for the scoring logic in isolation — no HTTP, no Express app,
// no auth. For end-to-end endpoint tests, see test/integration/.

const { scoreMarket } = require('../../backend/controllers/recommendationController');
const sampleUser = require('../fixtures/sample-user.json');
const sampleMarkets = require('../fixtures/sample-markets.json');

describe('scoreMarket()', () => {
    it('gives a higher score to a market whose tags overlap the user preferences', () => {
        const { score: bakeryScore } = scoreMarket(sampleMarkets.bakeryMatch, sampleUser);
        const { score: noOverlapScore } = scoreMarket(sampleMarkets.noOverlap, sampleUser);
        expect(bakeryScore).toBeGreaterThan(noOverlapScore);
    });

    it('explains why a market was recommended when tags overlap', () => {
        const { reasons } = scoreMarket(sampleMarkets.bakeryMatch, sampleUser);
        expect(reasons.length).toBeGreaterThan(0);
        expect(reasons[0]).toMatch(/bakery|pastry/);
    });

    it('still returns a positive score for a user with no preferences (cold start)', () => {
        const anonymousUser = { preferences: [], visited_market_ids: [] };
        const { score } = scoreMarket(sampleMarkets.bakeryMatch, anonymousUser);
        expect(score).toBeGreaterThan(0);
    });

    it('does not add the discovery bonus for a market the user already visited', () => {
        const visitedScore = scoreMarket(sampleMarkets.alreadyVisited, sampleUser).score;

        const notVisitedVersion = {...sampleMarkets.alreadyVisited, id: 'mkt-not-visited' };
        const notVisitedScore = scoreMarket(notVisitedVersion, sampleUser).score;

        // Same tags/rating/popularity, but the not-visited one gets the +5 discovery bonus
        expect(notVisitedScore).toBeGreaterThan(visitedScore);
    });

    it('handles a null/undefined user gracefully (anonymous request)', () => {
        const { score } = scoreMarket(sampleMarkets.bakeryMatch, null);
        expect(score).toBeGreaterThan(0);
    });
});