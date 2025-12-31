// src/seedAdmin.js
import db from './config/database.js'; // Pastikan path ini sesuai
import bcrypt from 'bcryptjs';

const createAdmin = async () => {
    const email = 'imut@silvergym.com';
    const password = 'imutgym123!'; // Password default
    const fullName = 'Imut';

    try {
        console.log('⏳ Creating Admin Account...');

        // 1. Cek apakah email sudah ada
        const [existing] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            console.log('⚠️  Email admin@silvergym.com sudah terdaftar.');
            process.exit(0);
        }

        // 2. Hash Password
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);

        // 3. Insert ke Users (Role ID 1 = Admin)
        const [userResult] = await db.execute(
            'INSERT INTO users (email, password_hash, role_id) VALUES (?, ?, ?)',
            [email, hash, 1] 
        );
        
        const userId = userResult.insertId;

        // 4. Insert ke Profiles
        await db.execute(
            'INSERT INTO profiles (user_id, full_name, phone_number, gender) VALUES (?, ?, ?, ?)',
            [userId, fullName, '081234567890', 'Male']
        );

        console.log(`
✅ Admin Created Successfully!
---------------------------
Email:    ${email}
Password: ${password}
Role ID:  1 (Admin)
---------------------------
`);
        process.exit(0);

    } catch (error) {
        console.error('❌ Error creating admin:', error);
        process.exit(1);
    }
};

createAdmin();