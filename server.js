const express = require('express');
const cors = require('cors');
const db = require('./database'); 
const { analyzeContent } = require('./detector');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

let activeRules = []; // Store as an array of objects to keep category association

async function loadRules() {
    try {
        // Pull keyword AND category
        const [rows] = await db.query("SELECT keyword, category FROM keyword_blocks WHERE domain IS NULL AND keyword IS NOT NULL");
        
        activeRules = rows.map(row => ({
            keyword: row.keyword.toLowerCase(),
            category: row.category || 'Manual'
        }));
        
        console.log("✅ Scout Rules Synced (with categories):", activeRules);
    } catch (err) {
        console.error("❌ Sync Error:", err.message);
    }
}

// Load rules on startup
loadRules();

// Re-sync every 30 seconds
setInterval(loadRules, 30000);

// 2. The Core Scanning API
app.post('/api/scan', async (req, res) => {
    const { url, content } = req.body;
    console.log("📥 Scan Request Received for:", url);

    let domain = 'Unknown';
    try { domain = new URL(url).hostname; } catch(e) {}

    try {
        // Analysis
        const analysis = analyzeContent(content, activeRules);
        
        if (analysis.isHarmful) {
            const matchedWord = analysis.match || analysis.word || 'Detected Pattern';
            console.log(`🚩 Harmful Content Found: ${matchedWord} on ${domain}`);

            // --- IMPROVED LOGGING LOGIC ---
            // We point to activity_logs with user_id: 1 (Admin/System)
            const logDetails = `SHIELD BLOCK: Keyword "${matchedWord}" detected on ${url}`;
            const logSql = "INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)";

            try {
                // timestamp is handled automatically by MariaDB (current_timestamp)
                await db.query(logSql, [1, 'shield_block', logDetails]);
                console.log("📝 Audit Trace saved to Activity Logs");
            } catch (dbErr) {
                console.error("❌ SQL Logging Error:", dbErr.message);
            }
            // --- END LOGGING LOGIC ---

            return res.json({ action: 'BLOCK', category: analysis.category || 'Manual' });
        }

        return res.json({ action: 'ALLOW' });
    } catch (err) {
        console.error("🔥 Server Error:", err.message);
        res.status(500).json({ action: 'ERROR' });
    }
});

// 3. Start the Server
app.listen(PORT, '127.0.0.1', () => {
    console.log(`🛡️  Senior Guard API: Online on http://127.0.0.1:${PORT}`);
    console.log(`📡 Use this for ngrok: ngrok http 127.0.0.1:3000`);
});