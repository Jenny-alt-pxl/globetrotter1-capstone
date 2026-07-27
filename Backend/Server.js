// server.js
// GlobeTrotter Yaoundé - Phase 1: The Monolith
//
// Architecture Overview (per course spec):
//   Client <-> [ API Layer | Business Logic | Data Access ] <-> JSON File
// A single server handles all requests, with data stored in a JSON file.
// This demonstrates the limitations of centralized architectures and
// provides a baseline that Phases 2-4 will improve on.

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const { PORT } = require('./config');
const authRoutes = require('./routes/auth');
const marketRoutes = require('./routes/markets');
const recommendationRoutes = require('./routes/recommendations');
const itineraryRoutes = require('./routes/itineraries');

const app = express();

app.use(cors());
app.use(bodyParser.json());

// Simple request log (stand-in for real observability, which arrives in Phase 4)
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
    next();
});

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'globetrotter-yaounde-monolith', phase: 1 });
});

// API Layer: REST endpoints for user registration, login, destination search,
// itinerary management (as specified in the course deck's "Endpoints to Implement")
app.use('/api/auth', authRoutes); // POST /register, POST /login
app.use('/api/destinations', marketRoutes); // GET /destinations, GET /destinations/:id
app.use('/api/recommendations', recommendationRoutes); // GET /recommendations
app.use('/api/itineraries', itineraryRoutes); // POST/GET /itineraries

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler (single point of failure by design - Phase 1 limitation!)
app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`🌍 GlobeTrotter Yaoundé monolith running on http://localhost:${PORT}`);
    });
}

module.exports = app; // exported for supertest in tests/