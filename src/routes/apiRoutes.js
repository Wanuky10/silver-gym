import express from 'express';
import { register, login } from '../controllers/authController.js';
import * as adminController from '../controllers/adminController.js';
import { isAuthenticated, isAdmin } from '../middlewares/authMiddleware.js';
import * as userController from '../controllers/userController.js';
import * as userPageController from '../controllers/userPageController.js';

const router = express.Router();

// Auth Public
router.post('/register', register);
router.post('/login', login);

/* --- ADMIN ROUTES (Protected) --- */

// Dashboard & Logs
router.get('/admin/stats', isAuthenticated, isAdmin, adminController.getDashboardStats);
router.get('/admin/logs', isAuthenticated, isAdmin, adminController.getActivityLogs);

// Users (Full CRUD)
router.get('/admin/users', isAuthenticated, isAdmin, adminController.getAllUsers);
router.post('/admin/users', isAuthenticated, isAdmin, adminController.createUser); // Create
router.put('/admin/users/:id', isAuthenticated, isAdmin, adminController.updateUser); // Update
router.delete('/admin/users/:id', isAuthenticated, isAdmin, adminController.deleteUser); // Delete

// Packages
router.get('/admin/packages', isAuthenticated, isAdmin, adminController.getPackages);
router.post('/admin/packages', isAuthenticated, isAdmin, adminController.createPackage);
router.delete('/admin/packages/:id', isAuthenticated, isAdmin, adminController.deletePackage);

// Schedules
router.get('/admin/schedules', isAuthenticated, isAdmin, adminController.getSchedules);
router.post('/admin/schedules', isAuthenticated, isAdmin, adminController.createSchedule);
router.delete('/admin/schedules/:id', isAuthenticated, isAdmin, adminController.deleteSchedule);

// Reservations
router.get('/admin/reservations', isAuthenticated, isAdmin, adminController.getReservations);
router.patch('/admin/reservations/:id', isAuthenticated, isAdmin, adminController.updateReservationStatus);


router.get('/profile', isAuthenticated, userController.getProfile);
router.put('/profile', isAuthenticated, userController.updateProfile);
router.put('/profile/password', isAuthenticated, userController.changePassword);

/* --- MEMBER/USER ROUTES (Protected) --- */
router.get('/user/home-data', isAuthenticated, userPageController.getHomeData);
router.get('/user/schedules', isAuthenticated, userPageController.getSchedulesByDate);
router.post('/user/book', isAuthenticated, userPageController.createReservation);

export default router;