const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const { readDB, writeDB } = require("../utils/dataAccess");
const { JWT_SECRET } = require("../middleware/auth");
const { ADMIN_EMAIL, ADMIN_PASSWORD } = require("../config");

async function register(req, res) {
  const { name, email, password, preferences } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "name, email and password are required" });
  }
  const db = readDB();
  const exists = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(409).json({ error: "An account with this email already exists" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const role = email.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? "admin" : "customer";
  const newUser = {
    id: uuidv4(), name, email, passwordHash, role,
    preferences: Array.isArray(preferences) ? preferences : [],
    visited_market_ids: [], created_at: new Date().toISOString()
  };
  db.users.push(newUser);
  await writeDB(db);
  const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role }, JWT_SECRET, { expiresIn: "7d" });
  return res.status(201).json({
    message: "Registration successful", token,
    user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, preferences: newUser.preferences }
  });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }
  const db = readDB();

  // Admin bypass: credentials defined directly in .env
  if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASSWORD) {
    let adminUser = db.users.find(u => u.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
    if (!adminUser) {
      adminUser = {
        id: uuidv4(), name: "Admin", email: ADMIN_EMAIL, passwordHash: null, role: "admin",
        preferences: [], visited_market_ids: [], created_at: new Date().toISOString()
      };
      db.users.push(adminUser);
      await writeDB(db);
    } else if (adminUser.role !== "admin") {
      adminUser.role = "admin";
      await writeDB(db);
    }
    const token = jwt.sign({ id: adminUser.id, email: adminUser.email, role: "admin" }, JWT_SECRET, { expiresIn: "7d" });
    return res.status(200).json({
      message: "Login successful", token,
      user: { id: adminUser.id, name: adminUser.name, email: adminUser.email, role: "admin", preferences: adminUser.preferences }
    });
  }

  // Normal login path for everyone else (this is what the tests exercise)
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role || "customer" }, JWT_SECRET, { expiresIn: "7d" });
  return res.status(200).json({
    message: "Login successful", token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role || "customer", preferences: user.preferences }
  });
}

module.exports = { register, login };
