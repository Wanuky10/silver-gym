// src/middlewares/authMiddleware.js
export const isAuthenticated = (req, res, next) => {
    if (req.session.userId) {
        return next();
    }
    res.status(401).json({ success: false, message: 'Unauthorized: Silakan login.' });
};

export const isAdmin = (req, res, next) => {
    if (req.session.roleId === 1) {
        return next();
    }
    res.status(403).json({ success: false, message: 'Forbidden: Akses khusus Admin.' });
};