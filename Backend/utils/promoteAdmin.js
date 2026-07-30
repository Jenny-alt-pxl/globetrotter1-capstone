const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', '..', 'database', 'data', 'db.json');

const email = process.argv[2];

if (!email) {
  console.error('Usage: node backend/utils/promoteAdmin.js <email>');
  process.exit(1);
}

const raw = fs.readFileSync(DB_PATH, 'utf-8');
const db = JSON.parse(raw);

const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

if (!user) {
  console.error(`No user found with email "${email}". Registered emails are:`);
  db.users.forEach(u => console.error(' -', u.email));
  process.exit(1);
}

user.role = 'admin';
fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');

console.log(`Success: ${user.name} <${user.email}> is now an admin.`);
console.log('Log out and log back in (on both index.html and admin.html) so the new role takes effect in your token.');
