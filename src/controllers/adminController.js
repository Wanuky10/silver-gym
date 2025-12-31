import db from '../config/database.js';
import bcrypt from 'bcryptjs';

/* ===========================
   1. DASHBOARD STATS
   =========================== */
export const getDashboardStats = async (req, res) => {
    try {
        const [users] = await db.execute('SELECT COUNT(*) as count FROM users');
        const [bookings] = await db.execute('SELECT COUNT(*) as count FROM reservations WHERE status = "Confirmed"');
        const [income] = await db.execute('SELECT SUM(amount) as total FROM payments WHERE payment_status = "Paid"');
        const [activeSchedules] = await db.execute('SELECT COUNT(*) as count FROM gym_schedules');

        res.json({
            success: true,
            data: {
                totalUsers: users[0].count,
                activeBookings: bookings[0].count,
                totalIncome: income[0].total || 0,
                activeSchedules: activeSchedules[0].count
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/* ===========================
   2. USER MANAGEMENT (FULL CRUD)
   =========================== */
// READ
export const getAllUsers = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT u.id, u.email, u.role_id, r.role_name, p.full_name, p.phone_number, u.created_at 
            FROM users u 
            JOIN roles r ON u.role_id = r.id 
            LEFT JOIN profiles p ON u.id = p.user_id
            ORDER BY u.created_at DESC
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// CREATE (Admin creates user)
export const createUser = async (req, res) => {
    try {
        const { full_name, email, phone, password, role_id } = req.body;

        // Cek Email
        const [existing] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) return res.status(400).json({ success: false, message: 'Email already exists.' });

        // Hash Password
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);

        // Insert User
        const [userResult] = await db.execute(
            'INSERT INTO users (email, password_hash, role_id) VALUES (?, ?, ?)',
            [email, hash, role_id || 2]
        );

        // Insert Profile
        await db.execute(
            'INSERT INTO profiles (user_id, full_name, phone_number) VALUES (?, ?, ?)',
            [userResult.insertId, full_name, phone]
        );

        res.json({ success: true, message: 'User created successfully.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// UPDATE
export const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { full_name, email, phone, role_id } = req.body;

        // Update Table Users
        await db.execute('UPDATE users SET email = ?, role_id = ? WHERE id = ?', [email, role_id, id]);

        // Update Table Profiles
        await db.execute('UPDATE profiles SET full_name = ?, phone_number = ? WHERE user_id = ?', [full_name, phone, id]);

        res.json({ success: true, message: 'User updated successfully.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// DELETE
export const deleteUser = async (req, res) => {
    try {
        // Karena ada Foreign Key constraint (ON DELETE CASCADE di Profile), cukup hapus parent di users
        await db.execute('DELETE FROM users WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'User deleted permanently.' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to delete user. Check related data.' });
    }
};

/* ===========================
   3. PACKAGE MANAGEMENT
   =========================== */
export const getPackages = async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM gym_packages');
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const createPackage = async (req, res) => {
    try {
        const { name, type, price, description } = req.body;
        await db.execute(
            'INSERT INTO gym_packages (name, type, price, description) VALUES (?, ?, ?, ?)',
            [name, type, price, description]
        );
        res.json({ success: true, message: 'Package created.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const deletePackage = async (req, res) => {
    try {
        await db.execute('DELETE FROM gym_packages WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Package deleted.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/* ===========================
   4. SCHEDULE MANAGEMENT
   =========================== */
export const getSchedules = async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM gym_schedules ORDER BY FIELD(day_of_week, "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"), start_time');
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const createSchedule = async (req, res) => {
    try {
        const { day_of_week, start_time, end_time, activity_name, trainer_name, capacity } = req.body;
        await db.execute(
            'INSERT INTO gym_schedules (day_of_week, start_time, end_time, activity_name, trainer_name, capacity) VALUES (?, ?, ?, ?, ?, ?)',
            [day_of_week, start_time, end_time, activity_name, trainer_name, capacity]
        );
        res.json({ success: true, message: 'Schedule added.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteSchedule = async (req, res) => {
    try {
        await db.execute('DELETE FROM gym_schedules WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Schedule removed.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/* ===========================
   5. RESERVATIONS
   =========================== */
export const getReservations = async (req, res) => {
    try {
        // Tambahkan JOIN ke tabel payments
        const [rows] = await db.execute(`
            SELECT r.id, r.booking_date, r.status, r.created_at,
                   u.email, p.full_name,
                   s.activity_name, s.start_time, s.day_of_week,
                   pay.payment_status, pay.amount
            FROM reservations r
            JOIN users u ON r.user_id = u.id
            LEFT JOIN profiles p ON u.id = p.user_id
            LEFT JOIN gym_schedules s ON r.schedule_id = s.id
            LEFT JOIN payments pay ON r.id = pay.reservation_id
            ORDER BY r.created_at DESC
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const updateReservationStatus = async (req, res) => {
    try {
        const { status } = req.body;
        await db.execute('UPDATE reservations SET status = ? WHERE id = ?', [status, req.params.id]);
        res.json({ success: true, message: `Booking ${status}.` });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

/* ===========================
   6. LOGS
   =========================== */
export const getActivityLogs = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT l.*, u.email FROM activity_logs l 
            LEFT JOIN users u ON l.user_id = u.id 
            ORDER BY l.created_at DESC LIMIT 100
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};