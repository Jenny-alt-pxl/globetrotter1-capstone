// test/integration/api.test.js
// Integration test suite for the Phase 1 Monolith — exercises the real
// HTTP endpoints end-to-end via Supertest. For isolated logic tests (no
// HTTP, no auth), see test/unit/.
//
// This file lives two levels below the project root, as a sibling of
// backend/, frontend/, and database/ (via test/) — paths below account
// for that extra nesting.
//
// NOTE ON DATA: These tests write to the real database/data/db.json (as per
// Phase 1's "JSON file, no database yet" design). We snapshot the file
// before all tests and restore it afterwards, so running tests repeatedly
// stays repeatable and doesn't pollute the seed data.

const fs = require('fs');
const path = require('path');
const request = require('supertest');

const DB_PATH = path.join(__dirname, '..', '..', 'database', 'data', 'db.json');
let originalDB;

beforeAll(() => {
    originalDB = fs.readFileSync(DB_PATH, 'utf-8');
});

afterAll(() => {
    fs.writeFileSync(DB_PATH, originalDB, 'utf-8');
});

const app = require('../../backend/server');

describe('GET /health', () => {
    it('reports the service is up', async() => {
        const res = await request(app).get('/health');
        expect(res.statusCode).toBe(200);
        expect(res.body.status).toBe('ok');
    });
});

describe('GET /api/destinations', () => {
    it('returns the seeded Messassi markets and supermarkets', async() => {
        const res = await request(app).get('/api/destinations');
        expect(res.statusCode).toBe(200);
        expect(res.body.count).toBeGreaterThan(0);
        const names = res.body.results.map(m => m.name);
        expect(names).toContain('Marché Messassi');
    });

    it('supports text search by query param', async() => {
        const res = await request(app).get('/api/destinations?q=' + encodeURIComponent('DÔVV'));
        expect(res.statusCode).toBe(200);
        expect(res.body.results.every(m => m.name.includes('DÔVV'))).toBe(true);
    });

    it('supports filtering by neighborhood', async() => {
        const res = await request(app).get('/api/destinations?neighborhood=Messassi');
        expect(res.statusCode).toBe(200);
        expect(res.body.results.length).toBeGreaterThan(0);
        expect(res.body.results.every(m => m.neighborhood.toLowerCase().includes('messassi'))).toBe(true);
    });

    it('supports filtering by tag', async() => {
        const res = await request(app).get('/api/destinations?tag=bakery');
        expect(res.statusCode).toBe(200);
        expect(res.body.results.every(m => m.tags.includes('bakery'))).toBe(true);
    });
});

describe('GET /api/destinations/:id', () => {
    it('returns a single market by id', async() => {
        const res = await request(app).get('/api/destinations/mkt-001');
        expect(res.statusCode).toBe(200);
        expect(res.body.name).toBe('Marché Messassi');
    });

    it('returns 404 for an unknown id', async() => {
        const res = await request(app).get('/api/destinations/does-not-exist');
        expect(res.statusCode).toBe(404);
    });
});

describe('GET /api/recommendations (anonymous)', () => {
    it('returns trending recommendations without auth', async() => {
        const res = await request(app).get('/api/recommendations');
        expect(res.statusCode).toBe(200);
        expect(res.body.personalized).toBe(false);
        expect(res.body.results.length).toBeGreaterThan(0);
        // Highest popularity/rated markets should score well
        expect(res.body.results[0]).toHaveProperty('recommendation_score');
    });

    it('respects the limit query param', async() => {
        const res = await request(app).get('/api/recommendations?limit=2');
        expect(res.statusCode).toBe(200);
        expect(res.body.results.length).toBe(2);
    });
});

describe('Auth: POST /api/auth/register and /api/auth/login', () => {
    const testUser = {
        name: 'Test User',
        email: `test.user.${Date.now()}@example.com`,
        password: 'SuperSecret123',
        preferences: ['bakery', 'groceries']
    };

    it('rejects registration with missing fields', async() => {
        const res = await request(app).post('/api/auth/register').send({ email: 'a@b.com' });
        expect(res.statusCode).toBe(400);
    });

    it('registers a new user and returns a token', async() => {
        const res = await request(app).post('/api/auth/register').send(testUser);
        expect(res.statusCode).toBe(201);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.email).toBe(testUser.email);
    });

    it('rejects duplicate registration with the same email', async() => {
        const res = await request(app).post('/api/auth/register').send(testUser);
        expect(res.statusCode).toBe(409);
    });

    it('rejects login with wrong password', async() => {
        const res = await request(app).post('/api/auth/login').send({ email: testUser.email, password: 'wrong' });
        expect(res.statusCode).toBe(401);
    });

    it('logs in successfully with correct credentials', async() => {
        const res = await request(app).post('/api/auth/login').send({ email: testUser.email, password: testUser.password });
        expect(res.statusCode).toBe(200);
        expect(res.body.token).toBeDefined();
    });
});

describe('Personalized recommendations + itineraries (authenticated flow)', () => {
    const user = {
        name: 'Aïcha Nguema',
        email: `aicha.${Date.now()}@example.com`,
        password: 'MarketLover2026',
        preferences: ['bakery', 'pastry']
    };
    let token;

    beforeAll(async() => {
        const res = await request(app).post('/api/auth/register').send(user);
        token = res.body.token;
    });

    it('rejects itinerary creation without a token', async() => {
        const res = await request(app).post('/api/itineraries').send({ title: 'x', market_ids: ['mkt-001'] });
        expect(res.statusCode).toBe(401);
    });

    it('personalizes recommendations toward bakery/pastry markets for this user', async() => {
        const res = await request(app)
            .get('/api/recommendations')
            .set('Authorization', `Bearer ${token}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.personalized).toBe(true);
        // Complexe Santa Lucia (bakery/pastry) should be recommended near the top
        const topNames = res.body.results.map(m => m.name);
        expect(topNames).toContain('Complexe Santa Lucia - Odza');
    });

    it('creates an itinerary for the authenticated user', async() => {
        const res = await request(app)
            .post('/api/itineraries')
            .set('Authorization', `Bearer ${token}`)
            .send({
                title: 'Weekend market run in Messassi',
                market_ids: ['mkt-001', 'mkt-002'],
                planned_date: '2026-08-01',
                notes: 'Buy produce at the market, then groceries at DÔVV'
            });
        expect(res.statusCode).toBe(201);
        expect(res.body.itinerary.market_ids).toEqual(['mkt-001', 'mkt-002']);
    });

    it('rejects an itinerary referencing an unknown market id', async() => {
        const res = await request(app)
            .post('/api/itineraries')
            .set('Authorization', `Bearer ${token}`)
            .send({ title: 'Bad trip', market_ids: ['not-a-real-id'] });
        expect(res.statusCode).toBe(400);
    });

    it('lists the itineraries with resolved market details', async() => {
        const res = await request(app)
            .get('/api/itineraries')
            .set('Authorization', `Bearer ${token}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.count).toBeGreaterThan(0);
        expect(res.body.results[0].markets[0]).toHaveProperty('name');
    });
});
