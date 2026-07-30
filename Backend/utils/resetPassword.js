const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");

const DB_PATH = path.join(__dirname, "..", "..", "database", "data", "db.json");

const email = process.argv[2];
const newPassword = process.argv[3];

if (!email || !newPassword) {
  console.error("Usage: node backend/utils/resetPassword.js <email> <newPassword>");
  process.exit(1);
}

const raw = fs.readFileSync(DB_PATH, "utf-8");
const db = JSON.parse(raw);

const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

if (!user) {
  console.error(`No user found with email "${email}". Registered emails are:`);
  db.users.forEach(u => console.error(" -", u.email));
  process.exit(1);
}

bcrypt.hash(newPassword, 10).then(hash => {
  user.passwordHash = hash;
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  console.log(`Success: password for ${user.email} has been reset.`);
  console.log(`You can now log in with: ${email} / ${newPassword}`);
});
