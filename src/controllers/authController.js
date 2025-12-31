import bcrypt from 'bcryptjs';
import * as userModel from '../models/userModel.js';

export const register = async (req, res) => {
    try {
        const { fullName, email, phone, password, confirmPassword } = req.body;

        // 1. Validasi Input Dasar
        if (!fullName || !email || !password || !confirmPassword) {
            return res.status(400).json({ success: false, message: 'Semua kolom wajib diisi.' });
        }
        if (password !== confirmPassword) {
            return res.status(400).json({ success: false, message: 'Konfirmasi password tidak cocok.' });
        }

        // 2. Cek Email Terdaftar
        const existingUser = await userModel.findUserByEmail(email);
        if (existingUser) {
            return res.status(409).json({ success: false, message: 'Email sudah terdaftar.' });
        }

        // 3. Hashing Password
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);

        // 4. Create User (Default Role: Member = 2)
        // Catatan: Admin dibuat manual via database atau halaman khusus admin
        const userId = await userModel.createUser(email, hash, 2);
        
        // 5. Create Profile
        await userModel.createProfile(userId, fullName, phone);

        // 6. Log Activity
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        await userModel.logActivity(userId, 'REGISTER', `New registration: ${email}`, ip);

        res.status(201).json({ success: true, message: 'Registrasi berhasil! Silakan login.' });

    } catch (error) {
        console.error('Register Error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Cari User
        const user = await userModel.findUserByEmail(email);
        if (!user) {
            return res.status(401).json({ success: false, message: 'Email atau password salah.' });
        }

        // 2. Cek Password
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Email atau password salah.' });
        }

        // 3. Set Session
        req.session.userId = user.id;
        req.session.roleId = user.role_id;
        
        // 4. Log Activity
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        await userModel.logActivity(user.id, 'LOGIN', 'User logged in', ip);

        // 5. Redirect URL berdasarkan Role
        const redirectUrl = user.role_id === 1 ? '/admin/dashboard' : '/home';

        res.json({ success: true, message: 'Login berhasil!', redirectUrl });

} catch (error) {
    console.error('Error Details:', error); // Log di server (aman)
    
    // Respon ke user (disensor)
    const message = process.env.NODE_ENV === 'production' 
        ? 'Terjadi kesalahan pada server.' 
        : error.message;
        
    res.status(500).json({ success: false, message });
}
};

export const logout = (req, res) => {
    req.session = null; // Hapus session
    res.redirect('/login');
};