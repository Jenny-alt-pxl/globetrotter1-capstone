const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, '..', '..', 'database', 'data', 'db.json');

const email = process.argv[2];
const password = process.argv[3];
const name = process.argv[4] || 'Admin';

if (!email || !password) {
    console.error('Usage: node backend/utils/setupAdmin.js <email> <password> [name]');
    process.exit(1);
}

if (!fs.existsSync(DB_PATH)) {
    console.error('Could not find database at:', DB_PATH);
    console.error('Make sure you are running this from the project root folder.');
    process.exit(1);
}

const raw = fs.readFileSync(DB_PATH, 'utf-8');
const db = JSON.parse(raw);

bcrypt.hash(password, 10).then(hash => {
    let user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (user) {
        user.passwordHash = hash;
        user.role = 'admin';
        console.log(`Updated existing account: ${email}`);
        console.log('  -> password reset, role set to admin.');
    } else {
        user = {
            id: uuidv4(),
            name,
            email,
            passwordHash: hash,
            role: 'admin',
            preferences: [],
            visited_market_ids: [],
            created_at: new Date().toISOString()
        };
        db.users.push(user);
        console.log(`Created new admin account: ${email}`);
    }

    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
    console.log('');
    console.log('Done. On admin.html, log in with:');
    console.log(`  Email:    ${email}`);
    console.log(`  Password: ${password}`);
});