
import db from '../config/database.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const login = async (req, res) => {
    try {
        // Mengambil data dari Body
        const { email, password } = req.body || {};

        // Validasi input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email dan password wajib diisi.'
            });
        }

        // Mencari akun berdasarkan email
        const [users] = await db.query(
            `SELECT id, name, email, password, role, status, tenant_id
             FROM users
             WHERE email = ?
             LIMIT 1`,
            [email]
        );

        const user = users[0];

        // Memeriksa akun dan password
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Email atau password salah.'
            });
        }

        // Mendukung format hash bcrypt $2y$
        const passwordHash = user.password.startsWith('$2y$')
            ? '$2b$' + user.password.slice(4)
            : user.password;

        const passwordValid = await bcrypt.compare(
            password,
            passwordHash
        );

        if (!passwordValid) {
            return res.status(401).json({
                success: false,
                message: 'Email atau password salah.'
            });
        }

        // Memeriksa status akun
        if (user.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: 'Akun tidak aktif.'
            });
        }

        // Memeriksa JWT Secret
        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET belum dikonfigurasi.');
        }

        // Membuat token JWT
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role,
                tenant_id: user.tenant_id
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '8h'
            }
        );

        // Respons login berhasil
        return res.status(200).json({
            success: true,
            message: 'Login berhasil.',
            data: {
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    tenant_id: user.tenant_id
                },
                token: token,
                token_type: 'Bearer',
                expires_in: '8h'
            }
        });

    } catch (error) {
        console.error('Login error:', error);

        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server.'
        });
    }
};
