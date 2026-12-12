
import db from './src/config/database.js';

try {
    const [rows] = await db.query(`
        SELECT
            id,
            role,
            status,
            tenant_id,
            CASE
                WHEN password LIKE '$2a$%'
                  OR password LIKE '$2b$%'
                  OR password LIKE '$2y$%'
                THEN 'bcrypt'
                WHEN password LIKE '$argon2%'
                THEN 'argon'
                ELSE 'format lain'
            END AS password_format
        FROM users
        LIMIT 5
    `);

    console.log('HASIL PEMERIKSAAN FORMAT PASSWORD:');
    console.table(rows);

} catch (error) {
    console.error('Gagal memeriksa akun:', error.message);
} finally {
    await db.end();
}
