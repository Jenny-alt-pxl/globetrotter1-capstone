const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../middleware/auth");
const { ADMIN_EMAIL, ADMIN_PASSWORD } = require("../config");

function simpleLogin(req, res) {
  const email = (req.body.email || "").trim().toLowerCase();
  const password = req.body.password || "";
  const expectedEmail = ADMIN_EMAIL.trim().toLowerCase();

  if (email === expectedEmail && password === ADMIN_PASSWORD) {
    const token = jwt.sign({ id: "admin-fixed-id", email: ADMIN_EMAIL, role: "admin" }, JWT_SECRET, { expiresIn: "7d" });
    return res.status(200).json({
      message: "Login successful",
      token,
      user: { id: "admin-fixed-id", name: "Admin", email: ADMIN_EMAIL, role: "admin", preferences: [] }
    });
  }

  return res.status(401).json({ error: "Invalid email or password" });
}

module.exports = { simpleLogin };
