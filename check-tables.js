
import db from './src/config/database.js';

try {
    const [tables] = await db.query('SHOW TABLES');

    console.log('DAFTAR TABEL DATABASE BANYUWANGI_ETICKET:');
    console.table(tables);

} catch (error) {
    console.error('Gagal membaca tabel:', error.message);

} finally {
    await db.end();
}
