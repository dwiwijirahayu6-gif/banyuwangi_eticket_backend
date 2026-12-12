
import db from '../config/database.js';

// Membuat slug dari nama destinasi
const createSlug = (text) => {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
};

// Mengubah gallery menjadi teks JSON jika berbentuk array/object
const formatGallery = (gallery) => {
    if (gallery === undefined || gallery === null) {
        return null;
    }

    if (typeof gallery === 'object') {
        return JSON.stringify(gallery);
    }

    return gallery;
};

// Memeriksa kepemilikan destinasi
const canManageDestination = (user, destination) => {
    if (user.role === 'super_admin') {
        return true;
    }

    return Number(user.tenant_id) === Number(destination.tenant_id);
};

// Mengambil jenis tiket berdasarkan ID destinasi
const getTicketTypesByDestination = async (destinationIds) => {
    if (!destinationIds.length) {
        return [];
    }

    const [ticketTypes] = await db.query(
        `SELECT
            id,
            tenant_id,
            destination_id,
            name,
            category,
            description,
            photo_path,
            price,
            stock_qty,
            prep_minutes,
            is_available
         FROM ticket_types
         WHERE destination_id IN (?)
           AND is_available = 1
           AND stock_qty > 0
           AND deleted_at IS NULL
         ORDER BY id ASC`,
        [destinationIds]
    );

    return ticketTypes;
};

// Menggabungkan data destinasi, tenant, dan jenis tiket
const attachRelations = async (destinations) => {
    if (!destinations.length) {
        return [];
    }

    const destinationIds = destinations.map(item => item.id);

    const ticketTypes = await getTicketTypesByDestination(destinationIds);

    return destinations.map(destination => {
        const relatedTicketTypes = ticketTypes.filter(
            ticket => Number(ticket.destination_id) === Number(destination.id)
        );

        return {
            ...destination,

            tenant: {
                id: destination.tenant_id,
                name: destination.tenant_name,
                code: destination.tenant_code,
                status: destination.tenant_status
            },

            ticketTypes: relatedTicketTypes
        };
    });
};

// GET: Menampilkan semua destinasi beserta tenant dan jenis tiket
export const getDestinations = async (req, res) => {
    try {
        const [destinations] = await db.query(
            `SELECT
                d.*,
                t.name AS tenant_name,
                t.code AS tenant_code,
                t.status AS tenant_status
             FROM destinations d
             INNER JOIN tenants t
                ON d.tenant_id = t.id
             WHERE t.status = 'active'
             ORDER BY d.id DESC`
        );

        const data = await attachRelations(destinations);

        return res.status(200).json({
            success: true,
            message: 'Data destinasi berhasil diambil.',
            total: data.length,
            data
        });

    } catch (error) {
        console.error('Get destinations error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil data destinasi.'
        });
    }
};

// GET: Menampilkan detail destinasi beserta tenant dan jenis tiket
export const getDestinationById = async (req, res) => {
    try {
        const { id } = req.params;

        const [destinations] = await db.query(
            `SELECT
                d.*,
                t.name AS tenant_name,
                t.code AS tenant_code,
                t.status AS tenant_status
             FROM destinations d
             INNER JOIN tenants t
                ON d.tenant_id = t.id
             WHERE d.id = ?
               AND t.status = 'active'
             LIMIT 1`,
            [id]
        );

        if (destinations.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Destinasi tidak ditemukan.'
            });
        }

        const data = await attachRelations(destinations);

        return res.status(200).json({
            success: true,
            message: 'Detail destinasi berhasil diambil.',
            data: data[0]
        });

    } catch (error) {
        console.error('Get destination error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil detail destinasi.'
        });
    }
};

// POST: Menambahkan destinasi
export const createDestination = async (req, res) => {
    try {
        const {
            name,
            tenant_id,
            description,
            location,
            operating_hours,
            facilities,
            safety_guidelines,
            gallery,
            image
        } = req.body;

        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Nama destinasi wajib diisi.'
            });
        }

        // Tenant admin hanya boleh memakai tenant miliknya sendiri
        const selectedTenantId = req.user.role === 'super_admin'
            ? tenant_id
            : req.user.tenant_id;

        if (!selectedTenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant ID wajib diisi.'
            });
        }

        const slug = createSlug(name);

        const [result] = await db.query(
            `INSERT INTO destinations
            (
                tenant_id,
                name,
                slug,
                description,
                location,
                operating_hours,
                facilities,
                safety_guidelines,
                gallery,
                image
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                selectedTenantId,
                name.trim(),
                slug,
                description ?? null,
                location ?? null,
                operating_hours ?? '08:00 - 16:00 WIB',
                facilities ?? null,
                safety_guidelines ?? null,
                formatGallery(gallery),
                image ?? null
            ]
        );

        const [newDestination] = await db.query(
            'SELECT * FROM destinations WHERE id = ?',
            [result.insertId]
        );

        return res.status(201).json({
            success: true,
            message: 'Destinasi berhasil ditambahkan.',
            data: newDestination[0]
        });

    } catch (error) {
        console.error('Create destination error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Slug destinasi sudah digunakan. Coba nama lain.'
            });
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({
                success: false,
                message: 'Tenant yang dipilih tidak ditemukan.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menambahkan destinasi.'
        });
    }
};

// PUT: Mengubah destinasi
export const updateDestination = async (req, res) => {
    try {
        const { id } = req.params;

        const [destinations] = await db.query(
            'SELECT * FROM destinations WHERE id = ? LIMIT 1',
            [id]
        );

        if (destinations.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Destinasi tidak ditemukan.'
            });
        }

        const destination = destinations[0];

        if (!canManageDestination(req.user, destination)) {
            return res.status(403).json({
                success: false,
                message: 'Anda tidak memiliki akses ke destinasi ini.'
            });
        }

        const allowedFields = [
            'name',
            'description',
            'location',
            'operating_hours',
            'facilities',
            'safety_guidelines',
            'gallery',
            'image'
        ];

        const updates = [];
        const values = [];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                let value = req.body[field];

                if (field === 'name') {
                    if (
                        typeof value !== 'string' ||
                        !value.trim()
                    ) {
                        return res.status(400).json({
                            success: false,
                            message: 'Nama destinasi tidak boleh kosong.'
                        });
                    }

                    value = value.trim();
                }

                if (field === 'gallery') {
                    value = formatGallery(value);
                }

                updates.push(`${field} = ?`);
                values.push(value);
            }
        }

        if (req.body.name !== undefined) {
            updates.push('slug = ?');
            values.push(createSlug(req.body.name));
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Tidak ada data yang diubah.'
            });
        }

        values.push(id);

        await db.query(
            `UPDATE destinations
             SET ${updates.join(', ')}
             WHERE id = ?`,
            values
        );

        const [updatedDestination] = await db.query(
            'SELECT * FROM destinations WHERE id = ?',
            [id]
        );

        return res.status(200).json({
            success: true,
            message: 'Destinasi berhasil diperbarui.',
            data: updatedDestination[0]
        });

    } catch (error) {
        console.error('Update destination error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Nama atau slug destinasi sudah digunakan.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal memperbarui destinasi.'
        });
    }
};

// DELETE: Menghapus destinasi
export const deleteDestination = async (req, res) => {
    try {
        const { id } = req.params;

        const [destinations] = await db.query(
            'SELECT * FROM destinations WHERE id = ? LIMIT 1',
            [id]
        );

        if (destinations.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Destinasi tidak ditemukan.'
            });
        }

        const destination = destinations[0];

        if (!canManageDestination(req.user, destination)) {
            return res.status(403).json({
                success: false,
                message: 'Anda tidak memiliki akses ke destinasi ini.'
            });
        }

        await db.query(
            'DELETE FROM destinations WHERE id = ?',
            [id]
        );

        return res.status(200).json({
            success: true,
            message: 'Destinasi berhasil dihapus.'
        });

    } catch (error) {
        console.error('Delete destination error:', error);

        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                success: false,
                message: 'Destinasi tidak dapat dihapus karena masih memiliki data terkait.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menghapus destinasi.'
        });
    }
};
