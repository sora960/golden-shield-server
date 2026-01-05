// server.js
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const app = express();
const PORT = 3000;

// Import our modules
const db = require('./database'); 
const { analyzeContent } = require('./detector');

// Middleware
app.use(cors());
app.use(bodyParser.urlencoded({ extended: true })); 
app.use(bodyParser.json());
app.set('view engine', 'ejs');

// Helper: Refresh rules from the MariaDB "Shared Brain"
async function loadRules() {
    try {
        const [rows] = await db.query("SELECT * FROM keywords");
        
        const newRules = {};
        if (rows && rows.length > 0) {
            rows.forEach(row => {
                if (!newRules[row.category]) newRules[row.category] = [];
                newRules[row.category].push(row.word);
            });
        }
        activeRules = newRules;
        console.log("✅ Detection Rules Updated from MariaDB:", activeRules);
    } catch (err) {
        console.error("❌ Sync Error: Failed to fetch keywords from MariaDB:", err.message);
    }
}

// --- ROUTES ---

// 1. Scanning Endpoint (FIXED)
app.post('/api/scan', (req, res) => {
    const { url, content } = req.body;
    let domain = 'Local File';
    try { domain = new URL(url).hostname; } catch(e) {}

    // --- FIX: TRACKING LOGIC ---
    const timestamp = new Date().toLocaleString();
    
    // We add 'Allowed' as the default status so the database is never empty
    db.run(`INSERT INTO visit_history (domain, timestamp, status) VALUES (?, ?, ?)`, 
        [domain, timestamp, 'Allowed'], 
        (err) => {
            if (err) console.log("History Error:", err.message);
    });
    // ---------------------------
    // Check Whitelist
    db.get(`SELECT * FROM whitelist WHERE domain = ?`, [domain], (err, row) => {
        if (row) return res.json({ action: 'ALLOW' });

        // Check Blacklist
        db.get(`SELECT * FROM blacklist WHERE domain = ?`, [domain], (err, row) => {
            if (row) {
                // Log the BLOCK event
                db.run(`INSERT INTO logs (domain, category) VALUES (?, ?)`, [domain, row.category]);
                return res.json({ action: 'BLOCK', category: row.category });
            }

            // CHECK CONTENT using Dynamic Rules
            const analysis = analyzeContent(content, activeRules); 
            
            if (analysis.isHarmful) {
                // Log the BLOCK event
                db.run(`INSERT INTO logs (domain, category) VALUES (?, ?)`, [domain, analysis.category]);
                return res.json({ action: 'BLOCK', category: analysis.category });
            }

            return res.json({ action: 'ALLOW' });
        });
    });
});

// 2. Admin Dashboard (Updated with Pagination)
app.get('/admin', (req, res) => {
    // Pagination Logic
    const limit = 10;
    const page = parseInt(req.query.page) || 1; // Default to page 1
    const offset = (page - 1) * limit;

    // Queries
    const countQuery = `SELECT COUNT(*) as total FROM logs`;
    const logsQuery = `SELECT * FROM logs ORDER BY timestamp DESC LIMIT ? OFFSET ?`;
    const whitelistQuery = `SELECT * FROM whitelist ORDER BY id DESC`;
    const blacklistQuery = `SELECT * FROM blacklist ORDER BY id DESC`;

    // 1. Get Total Count of Logs
    db.get(countQuery, [], (err, countRow) => {
        if (err) return console.error(err.message);
        const totalLogs = countRow.total;
        const totalPages = Math.ceil(totalLogs / limit);

        // 2. Get the specific page of Logs
        db.all(logsQuery, [limit, offset], (err, logs) => {
            if (err) return console.error(err.message);

            // 3. Get Whitelist
            db.all(whitelistQuery, [], (err, whitelist) => {
                if (err) return console.error(err.message);

                // 4. Get Blacklist
                db.all(blacklistQuery, [], (err, blacklist) => {
                    if (err) return console.error(err.message);

                    // Render with pagination data
                    res.render('dashboard', { 
                        logs: logs, 
                        whitelist: whitelist, 
                        blacklist: blacklist,
                        currentPage: page,
                        totalPages: totalPages
                    });
                });
            });
        });
    });
});

// 3. History Page
app.get('/admin/history', (req, res) => {
    db.all(`SELECT * FROM visit_history ORDER BY timestamp DESC`, [], (err, rows) => {
        if (err) return res.send("Error fetching history.");
        res.render('history', { history: rows });
    });
});

// 4. Rules Page (New)
app.get('/admin/rules', (req, res) => {
    db.all("SELECT * FROM keywords ORDER BY category, word", [], (err, rows) => {
        res.render('rules', { keywords: rows });
    });
});

// --- API ACTIONS ---

// Add Rule
app.post('/api/rules/add', (req, res) => {
    const { word, category } = req.body;
    db.run("INSERT INTO keywords (word, category) VALUES (?, ?)", [word, category], (err) => {
        loadRules(); // Refresh immediately
        res.redirect('/admin/rules');
    });
});

// Delete Rule
app.post('/api/rules/delete', (req, res) => {
    const { id } = req.body;
    db.run("DELETE FROM keywords WHERE id = ?", [id], (err) => {
        loadRules(); // Refresh immediately
        res.redirect('/admin/rules');
    });
});

// Update Category (Dashboard)
app.post('/api/update-category', (req, res) => {
    const { id, new_category } = req.body;
    db.run(`UPDATE logs SET category = ? WHERE id = ?`, [new_category, id], (err) => {
        res.redirect('/admin');
    });
});

// 3. Update Blacklist Action (Auto-Clean Logs)
app.post('/api/blacklist', (req, res) => {
    const { domain, category } = req.body;
    db.run(`INSERT OR IGNORE INTO blacklist (domain, category) VALUES (?, ?)`, [domain, category], (err) => {
        if (!err) {
            // AUTO-CLEAN: Delete logs because we have permanently handled this threat
            db.run(`DELETE FROM logs WHERE domain = ?`, [domain]);
            console.log(`Blacklisted and cleaned logs for: ${domain}`);
        }
        res.redirect('/admin');
    });
});

// 2. Update Whitelist Action (Auto-Clean Logs)
app.post('/api/whitelist', (req, res) => {
    const { domain } = req.body; // <--- This captures the specific domain from the button
    
    db.run(`INSERT OR IGNORE INTO whitelist (domain) VALUES (?)`, [domain], (err) => {
        if (!err) {
            // This line ensures the clean-up happens for ANY domain passed in the variable above
            db.run(`DELETE FROM logs WHERE domain = ?`, [domain]); 
            console.log(`Whitelisted and cleaned logs for: ${domain}`);
        }
        res.redirect('/admin');
    });
});

// Remove Whitelist
app.post('/api/whitelist/remove', (req, res) => {
    const { id } = req.body;
    db.run(`DELETE FROM whitelist WHERE id = ?`, [id], (err) => {
        res.redirect('/admin');
    });
});

// 4. Add Remove Blacklist Route
app.post('/api/blacklist/remove', (req, res) => {
    const { id } = req.body;
    db.run(`DELETE FROM blacklist WHERE id = ?`, [id], (err) => {
        res.redirect('/admin');
    });
});

// Clear History
app.post('/api/history/clear', (req, res) => {
    db.run(`DELETE FROM visit_history`, (err) => {
        res.redirect('/admin/history');
    });
});

// Blocked Page
app.get('/blocked', (req, res) => {
    const domain = req.query.domain || 'Unknown';
    const category = req.query.category || 'Harmful Content';
    res.render('blocked', { domain, category });
});


// --- INSTALL HUB ---

// 1. Enable downloading files from the 'public' folder
app.use(express.static('public'));

// 2. The Install Page Route
app.get('/install', (req, res) => {
    res.render('install');
});


// Start Server with Network Logging
app.listen(PORT, '0.0.0.0', () => { // <--- '0.0.0.0' allows access from other devices
    const os = require('os');
    const networkInterfaces = os.networkInterfaces();
    let myIP = 'localhost';

    // Automatically find the Network IP (192.168...)
    for (const devName in networkInterfaces) {
        const iface = networkInterfaces[devName];
        for (let i = 0; i < iface.length; i++) {
            const alias = iface[i];
            if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
                myIP = alias.address;
            }
        }
    }

    console.log(`--------------------------------------------------`);
    console.log(`✅ System Active!`);
    console.log(`   Local Access:   http://localhost:${PORT}/admin`);
    console.log(`   Network Access: http://${myIP}:${PORT}/admin`);
    console.log(`--------------------------------------------------`);
    console.log(`👉 Update your extension files to use: ${myIP}`);
});