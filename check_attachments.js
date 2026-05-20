const { Pool } = require('pg');
require('dotenv').config({ path: './backend/.env' });

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});

async function checkAttachments() {
    try {
        // First get the reclamation ID from the reference
        const reclamationQuery = await pool.query(
            `SELECT id, reference FROM reclamations WHERE reference = $1`,
            ['REC-2026-000003']
        );

        if (reclamationQuery.rows.length === 0) {
            console.log('Reclamation not found');
            process.exit(1);
        }

        const reclamationId = reclamationQuery.rows[0].id;
        console.log('Reclamation ID:', reclamationId);

        // Now get attachments
        const attachmentsQuery = await pool.query(
            `SELECT id, file_path, file_type FROM reclamation_attachments WHERE reclamation_id = $1`,
            [reclamationId]
        );

        console.log('\nAttachments found:', attachmentsQuery.rows.length);
        attachmentsQuery.rows.forEach(att => {
            console.log(`  - ID: ${att.id}, Path: ${att.file_path}, Type: ${att.file_type}`);
        });

        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

checkAttachments();
