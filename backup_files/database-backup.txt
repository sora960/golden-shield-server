// database.js
const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./system.db', (err) => {
    if (err) console.error("DB Error:", err.message);
    else console.log('Connected to the SQLite database.');
});

db.serialize(() => {
    // 1. Blacklist
    db.run(`CREATE TABLE IF NOT EXISTS blacklist (id INTEGER PRIMARY KEY AUTOINCREMENT, domain TEXT UNIQUE, category TEXT)`);
    // 2. Whitelist
    db.run(`CREATE TABLE IF NOT EXISTS whitelist (id INTEGER PRIMARY KEY AUTOINCREMENT, domain TEXT UNIQUE)`);
    // 3. Logs
    db.run(`CREATE TABLE IF NOT EXISTS logs (id INTEGER PRIMARY KEY AUTOINCREMENT, domain TEXT, category TEXT, timestamp DATETIME DEFAULT CURRENT_TIMESTAMP)`);
    // 4. History
    db.run(`CREATE TABLE IF NOT EXISTS visit_history (id INTEGER PRIMARY KEY AUTOINCREMENT, domain TEXT, status TEXT, timestamp DATETIME DEFAULT CURRENT_TIMESTAMP)`);

    // 5. KEYWORDS (The New Control Table)
    db.run(`CREATE TABLE IF NOT EXISTS keywords (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        word TEXT UNIQUE,
        category TEXT
    )`, () => {
        // Insert Defaults ONLY if table is empty
        db.get("SELECT count(*) as count FROM keywords", (err, row) => {
            if (row.count === 0) {
                const defaults = [
                    ['porn', 'Adult Content'], ['xxx', 'Adult Content'], ['18+', 'Adult Content'],
                    ['urgent', 'Potential Scam'], ['winner', 'Potential Scam'], ['bank transfer', 'Potential Scam'],
                    ['confirm password', 'Phishing'], ['account suspended', 'Phishing']
                ];
                const stmt = db.prepare("INSERT INTO keywords (word, category) VALUES (?, ?)");
                defaults.forEach(d => stmt.run(d));
                stmt.finalize();
                console.log("Default detection rules loaded into Database.");
            }
        });
    });
});

module.exports = db;