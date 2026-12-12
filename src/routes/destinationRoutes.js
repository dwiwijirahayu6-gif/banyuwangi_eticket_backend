
import express from 'express';

import {
    getDestinations,
    getDestinationById,
    createDestination,
    updateDestination,
    deleteDestination
} from '../controllers/destinationController.js';

import {
    authenticateToken,
    authorizeRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// GET semua destinasi
router.get('/', getDestinations);

// GET detail destinasi
router.get('/:id', getDestinationById);

// POST tambah destinasi
router.post(
    '/',
    authenticateToken,
    authorizeRoles('super_admin', 'tenant_admin'),
    createDestination
);

// PUT ubah destinasi
router.put(
    '/:id',
    authenticateToken,
    authorizeRoles('super_admin', 'tenant_admin'),
    updateDestination
);

// DELETE hapus destinasi
router.delete(
    '/:id',
    authenticateToken,
    authorizeRoles('super_admin', 'tenant_admin'),
    deleteDestination
);

export default router;
