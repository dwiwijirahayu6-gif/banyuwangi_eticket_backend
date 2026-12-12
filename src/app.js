
import express from 'express';
import cors from 'cors';

// Import routes
import authRoutes from './routes/authRoutes.js';
import destinationRoutes from './routes/destinationRoutes.js';

const app = express();

// ========================================
// MIDDLEWARE
// ========================================

app.use(cors());

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

// Debug request untuk melihat data yang diterima
app.use((req, res, next) => {
    console.log('-----------------------------------');
    console.log('Request:', req.method, req.originalUrl);
    console.log('Request Body:', req.body);
    next();
});

// ========================================
// API ROUTES
// ========================================

// Halaman utama API
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Banyuwangi E-Ticket REST API aktif'
    });
});

// Pengecekan kesehatan API
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'API berjalan dengan baik'
    });
});

// Route autentikasi
app.use('/api/auth', authRoutes);

// Route destinasi wisata
app.use('/api/destinations', destinationRoutes);

// ========================================
// ROUTE TIDAK DITEMUKAN
// ========================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint tidak ditemukan.'
    });
});

// ========================================
// ERROR HANDLER
// ========================================

app.use((err, req, res, next) => {
    console.error('Server Error:', err);

    if (res.headersSent) {
        return next(err);
    }

    res.status(500).json({
        success: false,
        message: 'Terjadi kesalahan pada server.'
    });
});

// ========================================
// EXPORT APP
// ========================================

export default app;
