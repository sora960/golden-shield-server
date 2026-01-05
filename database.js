const mysql = require('mysql2');

// Connection Pool: The "Shared Brain" link
const pool = mysql.createPool({
    user: 'blocker_user',
    password: 'your_password', // Change this to your actual MariaDB password
    database: 'pihole_dashboard',
    socketPath: '/run/mysqld/mysqld.sock', // High-speed Arch Linux tunnel
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test connection immediately
pool.getConnection((err, connection) => {
    if (err) {
        console.error('❌ Phase 1 Error: Could not connect to MariaDB:', err.message);
        return;
    }
    console.log('✅ Phase 1 Success: Node.js is now linked to MariaDB via socket.');
    connection.release(); // Put the connection back in the pool
});

module.exports = pool.promise(); // We use .promise() to make the code cleaner later