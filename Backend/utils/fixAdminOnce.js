const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const DB_PATH = path.join(__dirname, "..", "..", "database", "data", "db.json");
const email = process.argv[2];
const password = process.argv[3];

if (!email || !password) {
  console.error("Usage: node backend/utils/fixAdminOnce.js <email> <password>");
  process.exit(1);
}

const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
const before = db.users.length;
const removed = db.users.filter(u => u.email.toLowerCase() === email.toLowerCase());
db.users = db.users.filter(u => u.email.toLowerCase() !== email.toLowerCase());

console.log(`Removed ${removed.length} existing record(s) for ${email}:`);
removed.forEach(u => console.log(`  - id=${u.id} role=${u.role}`));

bcrypt.hash(password, 10).then(hash => {
  const cleanAdmin = {
    id: uuidv4(), name: "Jenny", email: email, passwordHash: hash, role: "admin",
    preferences: [], visited_market_ids: [], created_at: new Date().toISOString()
  };
  db.users.push(cleanAdmin);
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  console.log("");
  console.log("Created ONE clean admin account. Total users before:", before, "| after:", db.users.length);
  console.log("Log in with:", email, "/", password);
});
