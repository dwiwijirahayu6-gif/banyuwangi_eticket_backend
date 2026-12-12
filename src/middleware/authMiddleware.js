
import jwt from 'jsonwebtoken';

// Middleware untuk memeriksa token JWT
export const authenticateToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        // Memeriksa apakah token tersedia
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Token tidak ditemukan. Silakan login terlebih dahulu.'
            });
        }

        // Mengambil token dari header
        const token = authHeader.split(' ')[1];

        // Memverifikasi token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Menyimpan data pengguna ke request
        req.user = decoded;

        next();

    } catch (error) {
        console.error('JWT Error:', error.message);

        return res.status(401).json({
            success: false,
            message: 'Token tidak valid atau sudah kedaluwarsa.'
        });
    }
};

// Middleware untuk memeriksa role pengguna
export const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {

        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Silakan login terlebih dahulu.'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Anda tidak memiliki izin untuk mengakses fitur ini.'
            });
        }

        next();
    };
};
