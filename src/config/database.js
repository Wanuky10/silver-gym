import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Cek jika kita sedang di environment production (biasanya diset oleh provider hosting)
if (process.env.NODE_ENV === 'production') {
    dbConfig.ssl = {
        rejectUnauthorized: false // Sering diperlukan untuk database cloud gratisan/shared
    };
}

const pool = mysql.createPool(dbConfig);

console.log(`✅ Database pool created. Environment: ${process.env.NODE_ENV || 'development'}`);

export default pool;