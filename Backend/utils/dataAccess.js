// utils/dataAccess.js
// Phase 1 Monolith: JSON file storage (no database yet).
// Key Insight from the course deck: JSON files are not designed for concurrent
// access (no transactions, no indexing). We wrap every read/write with a very
// simple in-process queue/lock so concurrent requests don't corrupt the file.
// This limitation is exactly what Phase 2 (microservices + real DB) will solve.

const fs = require('fs');
const path = require('path');

// database/ is a top-level folder, a sibling of backend/. The live file
// lives at database/data/db.json (see database/schema/schema.md). This file
// sits at backend/utils/dataAccess.js, so we go up two levels to reach
// database/, then into data/.
const DB_PATH = path.join(__dirname, '..', '..', 'database', 'data', 'db.json');

let writeQueue = Promise.resolve();

function readDB() {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw);
}

function writeDB(data) {
    // Queue writes so two near-simultaneous requests can't clobber each other.
    writeQueue = writeQueue.then(() => {
        fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
    });
    return writeQueue;
}

module.exports = { readDB, writeDB, DB_PATH };