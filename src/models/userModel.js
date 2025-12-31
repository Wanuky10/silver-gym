import db from '../config/database.js';

export const findUserByEmail = async (email) => {
    const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0];
};

export const createUser = async (email, passwordHash, roleId) => {
    const [result] = await db.execute(
        'INSERT INTO users (email, password_hash, role_id) VALUES (?, ?, ?)',
        [email, passwordHash, roleId]
    );
    return result.insertId;
};

export const createProfile = async (userId, fullName, phone) => {
    await db.execute(
        'INSERT INTO profiles (user_id, full_name, phone_number) VALUES (?, ?, ?)',
        [userId, fullName, phone]
    );
};

export const logActivity = async (userId, action, details, ip) => {
    await db.execute(
        'INSERT INTO activity_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)',
        [userId, action, details, ip]
    );
};