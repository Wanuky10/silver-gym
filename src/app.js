import express from 'express';
import path from 'path';
import cookieSession from 'cookie-session';
import { fileURLToPath } from 'url';
import apiRoutes from './routes/apiRoutes.js';
import viewRoutes from './routes/viewRoutes.js';
import { logout } from './controllers/authController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.set('trust proxy', 1);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Session Config
app.use(cookieSession({
    name: 'silver-session',
    keys: [process.env.SESSION_SECRET],
    maxAge: 24 * 60 * 60 * 1000,
    // Secure: true artinya cookie hanya dikirim jika via HTTPS
    // Kita aktifkan hanya jika di production
    secure: process.env.NODE_ENV === 'production', 
    httpOnly: true, // Mencegah akses cookie via JS client (XSS Protection)
    sameSite: 'lax'
}));
// Routes
app.use('/', viewRoutes);
app.use('/api', apiRoutes);
app.get('/auth/logout', logout); // Logout route

export default app;