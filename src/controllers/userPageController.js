// src/controllers/userPageController.js
import db from '../config/database.js';

// 1. GET HOME DATA (Packages)
export const getHomeData = async (req, res) => {
    try {
        const [packages] = await db.execute('SELECT * FROM gym_packages');
        res.json({ success: true, data: { packages } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 2. GET AVAILABLE SCHEDULES (By Date)
export const getSchedulesByDate = async (req, res) => {
    try {
        const { date } = req.query; // Format dari frontend: YYYY-MM-DD
        if (!date) return res.status(400).json({ success: false, message: 'Date required' });

        // Konversi Tanggal ke Nama Hari (Monday, Tuesday, etc.)
        const dateObj = new Date(date);
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayName = days[dateObj.getDay()];

        // Query Kompleks: 
        // Ambil jadwal hari itu + Hitung berapa orang yang sudah booking di tanggal tersebut
        const [rows] = await db.execute(`
            SELECT s.*, 
            (SELECT COUNT(*) FROM reservations r 
             WHERE r.schedule_id = s.id 
             AND r.booking_date = ? 
             AND r.status != 'Cancelled') as booked_count
            FROM gym_schedules s
            WHERE s.day_of_week = ?
            ORDER BY s.start_time ASC
        `, [date, dayName]);

        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 3. CREATE RESERVATION (Booking Action)
// 3. CREATE RESERVATION (With Payment Transaction)
export const createReservation = async (req, res) => {
    const connection = await db.getConnection(); // Gunakan connection untuk transaction
    try {
        await connection.beginTransaction(); // Mulai Transaksi

        const userId = req.session.userId;
        const { schedule_id, booking_date } = req.body;

        if (!userId) throw new Error('Please login first.');

        // A. Cek Double Booking
        const [existing] = await connection.execute(`
            SELECT id FROM reservations 
            WHERE user_id = ? AND schedule_id = ? AND booking_date = ? AND status != 'Cancelled'
        `, [userId, schedule_id, booking_date]);

        if (existing.length > 0) throw new Error('You already booked this class.');

        // B. Cek Kapasitas
        const [schedule] = await connection.execute('SELECT capacity, id FROM gym_schedules WHERE id = ? FOR UPDATE', [schedule_id]);
        if (schedule.length === 0) throw new Error('Schedule not found.');

        const [countResult] = await connection.execute(`
            SELECT COUNT(*) as total FROM reservations 
            WHERE schedule_id = ? AND booking_date = ? AND status != 'Cancelled'
        `, [schedule_id, booking_date]);

        if (countResult[0].total >= schedule[0].capacity) throw new Error('Class is full.');

        // C. Insert Booking (Status: Pending Approval, tapi Payment sudah Paid)
        const [resBooking] = await connection.execute(
            'INSERT INTO reservations (user_id, schedule_id, booking_date, status) VALUES (?, ?, ?, "Pending")',
            [userId, schedule_id, booking_date]
        );

        const reservationId = resBooking.insertId;

        // D. Insert Payment (Simulasi Lunas)
        // Kita asumsikan harga flat $15 atau ambil dari tabel packages jika relasinya ada. 
        // Untuk simpelnya kita hardcode atau anggap user membayar sesuai harga paket.
        await connection.execute(
            'INSERT INTO payments (reservation_id, amount, payment_method, payment_status) VALUES (?, ?, ?, ?)',
            [reservationId, 15.00, 'Credit Card', 'Paid']
        );

        await connection.commit(); // Simpan perubahan
        res.json({ success: true, message: 'Booking & Payment successful!' });

    } catch (error) {
        await connection.rollback(); // Batalkan jika error
        res.status(500).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};