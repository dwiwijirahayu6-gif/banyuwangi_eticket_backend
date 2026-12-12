
import express from 'express';

import { login } from '../controllers/authController.js';

import {
    authenticateToken,
    authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Login
router.post('/login', login);

// Mengambil profil pengguna yang sedang login
router.get('/me', authenticateToken, (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Data pengguna berhasil diambil.',
        data: {
            id: req.user.id,
            email: req.user.email,
            role: req.user.role,
            tenant_id: req.user.tenant_id
        }
    });
});

// Contoh endpoint khusus super admin
router.get(
    '/admin-test',
    authenticateToken,
    authorizeRoles('super_admin'),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: 'Akses super admin berhasil.',
            user: req.user
        });
    }
);

export default router;
