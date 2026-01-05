const mysql = require('mysql2/promise');

async function test() {
    try {
        const connection = await mysql.createConnection({
            user: 'blocker_user',
            password: 'your_password', // Put your actual password here
            database: 'pihole_dashboard',
            socketPath: '/run/mysqld/mysqld.sock'
        });
        console.log("✅ SUCCESS: Node.js reached the MariaDB Brain!");
        
        const [rows] = await connection.execute('SHOW TABLES');
        console.log("Current Tables:", rows.map(r => Object.values(r)[0]));
        
        await connection.end();
    } catch (err) {
        console.error("❌ CONNECTION FAILED:", err.message);
    }
}
test();