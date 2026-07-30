const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");

const { PORT } = require("./config");
const authRoutes = require("./routes/auth");
const marketRoutes = require("./routes/markets");
const recommendationRoutes = require("./routes/recommendations");
const itineraryRoutes = require("./routes/itineraries");

const app = express();

app.use(cors());
app.use(bodyParser.json());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", service: "yaounde-market-hub", phase: 1 });
});

app.use("/api/auth", authRoutes);
app.use("/api/destinations", marketRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/itineraries", itineraryRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Yaounde Market Hub monolith running on http://localhost:${PORT}`);
  });
}

module.exports = app;
