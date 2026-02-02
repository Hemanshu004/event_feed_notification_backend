import fs from 'fs';
import path from 'path';
import pool from './index';

async function migrate() {
    const client = await pool.connect();
    try {
        console.log('Starting migration...');
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        await client.query('BEGIN');
        await client.query(schemaSql);
        await client.query('COMMIT');

        console.log('Migration completed successfully.');
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', err);
        process.exit(1);
    } finally {
        client.release();
        // Close pool to allow script to exit
        await pool.end();
    }
}

migrate();
