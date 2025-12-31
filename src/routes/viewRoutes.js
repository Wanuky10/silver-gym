import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const viewsPath = path.join(__dirname, '../../views');

const router = express.Router();

// Middleware sederhana untuk redirect jika sudah login
const redirectIfLoggedIn = (req, res, next) => {
    if (req.session.userId) {
        return res.redirect(req.session.roleId === 1 ? '/admin/dashboard' : '/home');
    }
    next();
};

router.get('/', redirectIfLoggedIn, (req, res) => res.sendFile(path.join(viewsPath, 'auth/login.html')));
router.get('/login', redirectIfLoggedIn, (req, res) => res.sendFile(path.join(viewsPath, 'auth/login.html')));
router.get('/register', redirectIfLoggedIn, (req, res) => res.sendFile(path.join(viewsPath, 'auth/register.html')));

router.get('/admin/dashboard', (req, res) => {
    // Cek session manual untuk view protection
    if(!req.session.userId || req.session.roleId !== 1) return res.redirect('/login');
    res.sendFile(path.join(viewsPath, 'admin/dashboard.html'));
});

// Route Profile Settings (Bisa diakses Admin & User)
router.get('/profile/settings', (req, res) => {
    if (!req.session.userId) return res.redirect('/login');
    res.sendFile(path.join(viewsPath, 'profile/settings.html'));
});

// User Pages (Protected)
router.get('/home', (req, res) => {
    if (!req.session.userId) return res.redirect('/login');
    res.sendFile(path.join(viewsPath, 'users/home.html'));
});

router.get('/about', (req, res) => {
    if (!req.session.userId) return res.redirect('/login');
    res.sendFile(path.join(viewsPath, 'users/about.html'));
});

router.get('/reserve', (req, res) => {
    if (!req.session.userId) return res.redirect('/login');
    res.sendFile(path.join(viewsPath, 'users/reserve.html'));
});

export default router;