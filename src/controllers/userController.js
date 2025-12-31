// src/controllers/userController.js
import db from '../config/database.js';
import bcrypt from 'bcryptjs';

// 1. GET PROFILE (Ambil data user yang sedang login)
export const getProfile = async (req, res) => {
    try {
        const userId = req.session.userId;
        if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

        // GANTI KE LEFT JOIN: Agar jika profile belum ada, data user tetap terambil
        const [rows] = await db.execute(`
            SELECT u.email, u.role_id, p.full_name, p.phone_number, p.address, p.gender 
            FROM users u
            LEFT JOIN profiles p ON u.id = p.user_id
            WHERE u.id = ?
        `, [userId]);

        if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });

        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Get Profile Error:', error); // Log error di terminal server
        res.status(500).json({ success: false, message: 'Server Error' });
    }
};
// 2. UPDATE PROFILE (Update data diri)
export const updateProfile = async (req, res) => {
    try {
        const userId = req.session.userId;
        const { full_name, email, phone_number, address, gender } = req.body;

        // Validasi Email Unik (jika user mengganti email)
        const [existing] = await db.execute('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'Email already in use by another account.' });
        }

        // Update Table Users (Email)
        await db.execute('UPDATE users SET email = ? WHERE id = ?', [email, userId]);

        // Update Table Profiles
        await db.execute(
            'UPDATE profiles SET full_name = ?, phone_number = ?, address = ?, gender = ? WHERE user_id = ?',
            [full_name, phone_number, address, gender, userId]
        );

        res.json({ success: true, message: 'Profile updated successfully.' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to update profile.' });
    }
};

// 3. CHANGE PASSWORD
export const changePassword = async (req, res) => {
    try {
        const userId = req.session.userId;
        const { currentPassword, newPassword, confirmPassword } = req.body;

        if (newPassword !== confirmPassword) {
            return res.status(400).json({ success: false, message: 'New password confirmation does not match.' });
        }

        // Ambil hash password lama dari DB
        const [rows] = await db.execute('SELECT password_hash FROM users WHERE id = ?', [userId]);
        const user = rows[0];

        // Verifikasi password lama
        const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
        }

        // Hash password baru
        const salt = await bcrypt.genSalt(10);
        const newHash = await bcrypt.hash(newPassword, salt);

        // Update DB
        await db.execute('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, userId]);

        res.json({ success: true, message: 'Password changed successfully.' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to change password.' });
    }
};