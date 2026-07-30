const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const { readDB, writeDB } = require("../utils/dataAccess");
const { PORT, JWT_SECRET } = require("../config");
const { searchMarkets, getMarketById } = require("../controllers/marketController");
const { upload } = require("../utils/upload");

function checkAdmin(req, res, next) {
  const header = req.headers["authorization"];
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing Authorization header" });
  }
  try {
    const decoded = jwt.verify(header.split(" ")[1], JWT_SECRET);
    if (decoded.role !== "admin") return res.status(403).json({ error: "Admin access required" });
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

router.get("/", searchMarkets);
router.get("/:id", getMarketById);

router.post("/", checkAdmin, async (req, res) => {
  const { name, type, neighborhood, address, description, tags, price_range, opening_hours } = req.body;
  if (!name || !type || !neighborhood) return res.status(400).json({ error: "name, type and neighborhood are required" });
  const db = readDB();
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const newMarket = {
    id: "mkt-" + uuidv4().slice(0, 8), slug, name, type, neighborhood,
    address: address || "", description: description || "",
    tags: Array.isArray(tags) ? tags : [], price_range: price_range || "medium",
    rating: 0, review_count: 0, opening_hours: opening_hours || "",
    busiest_day: "", payment_methods: ["cash"], latitude: null, longitude: null,
    popularity_score: 0, image: null
  };
  db.markets.push(newMarket);
  await writeDB(db);
  res.status(201).json({ message: "Market created", market: newMarket });
});

router.put("/:id", checkAdmin, async (req, res) => {
  const db = readDB();
  const market = db.markets.find(m => m.id === req.params.id);
  if (!market) return res.status(404).json({ error: "Market not found" });
  ["name","type","neighborhood","address","description","tags","price_range","opening_hours","busiest_day","payment_methods","rating"].forEach(f => {
    if (req.body[f] !== undefined) market[f] = req.body[f];
  });
  await writeDB(db);
  res.status(200).json({ message: "Market updated", market });
});

router.delete("/:id", checkAdmin, async (req, res) => {
  const db = readDB();
  const idx = db.markets.findIndex(m => m.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Market not found" });
  db.markets.splice(idx, 1);
  await writeDB(db);
  res.status(200).json({ message: "Market deleted" });
});

router.post("/:id/image", checkAdmin, upload.single("image"), async (req, res) => {
  const db = readDB();
  const market = db.markets.find(m => m.id === req.params.id);
  if (!market) return res.status(404).json({ error: "Market not found" });
  if (!req.file) return res.status(400).json({ error: "No image file received." });
  market.image = `http://localhost:${PORT}/uploads/${req.file.filename}`;
  await writeDB(db);
  res.status(200).json({ message: "Image uploaded", market });
});

module.exports = router;
