
import db from './src/config/database.js';

try {
    const [rows] = await db.query('SELECT DATABASE() AS nama_database');

    console.log('Koneksi MySQL berhasil!');
    console.log('Database aktif:', rows[0].nama_database);

} catch (error) {
    console.error('Koneksi MySQL gagal:', error.message);

} finally {
    await db.end();
}
