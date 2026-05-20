const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: './backend/.env' });

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});

async function debugAttachments() {
    try {
        // First get the reclamation ID from the reference
        const reclamationQuery = await pool.query(
            `SELECT id, reference FROM reclamations WHERE reference = $1`,
            ['REC-2026-000003']
        );

        if (reclamationQuery.rows.length === 0) {
            console.log('❌ Reclamation not found');
            process.exit(1);
        }

        const reclamationId = reclamationQuery.rows[0].id;
        console.log('✓ Reclamation ID:', reclamationId);
        console.log('✓ Reference:', reclamationQuery.rows[0].reference);

        // Now get attachments
        const attachmentsQuery = await pool.query(
            `SELECT id, file_path, file_type FROM reclamation_attachments WHERE reclamation_id = $1`,
            [reclamationId]
        );

        console.log('\n📁 Attachments in database:', attachmentsQuery.rows.length);
        
        if (attachmentsQuery.rows.length === 0) {
            console.log('❌ No attachments found for this reclamation!');
            process.exit(0);
        }

        // Check if files exist
        const projectRoot = path.join(__dirname, 'backend');
        console.log('📍 Project root:', projectRoot);
        
        attachmentsQuery.rows.forEach((att, idx) => {
            console.log(`\n📄 Attachment ${idx + 1}:`);
            console.log(`   - ID: ${att.id}`);
            console.log(`   - DB Path: ${att.file_path}`);
            console.log(`   - Type: ${att.file_type}`);
            
            // Try to find the file
            const fullPath = path.join(projectRoot, att.file_path);
            const exists = fs.existsSync(fullPath);
            console.log(`   - Full path: ${fullPath}`);
            console.log(`   - File exists: ${exists ? '✓ YES' : '❌ NO'}`);
            
            // Also check if file exists with different path variations
            const variations = [
                att.file_path,
                path.join(projectRoot, att.file_path),
                path.join(__dirname, att.file_path)
            ];
            
            for (const v of variations) {
                if (fs.existsSync(v)) {
                    console.log(`   - Found at: ${v}`);
                }
            }
        });

        console.log('\n\n=== URL That Frontend Will Request ===');
        attachmentsQuery.rows.forEach((att, idx) => {
            const url = `http://localhost:5000/${att.file_path}`;
            console.log(`${idx + 1}. ${url}`);
        });

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
        process.exit(1);
    }
}

debugAttachments();
