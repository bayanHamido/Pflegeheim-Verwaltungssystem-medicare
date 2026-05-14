/*
 * Datei: psql.js
 * Einrichten der PSQL Verbindung mit Umgebungsvariablen und eine Query
 * Helper-Funktion
 */

import { Pool } from 'pg';
import 'dotenv/config';

// PSQL LOGIN//
export const pool = new Pool({
    user: process.env.PGUSER,
    host: process.env.PGHOST,
    database: process.env.PGDATABASE,
    password: process.env.PGPASSWORD,
    port: parseInt(process.env.PGPORT, 10),
});

export async function query(text, params) {
    try {
        return await pool.query(text, params);
    } catch (err) {
        console.error('DB query error', err);
        throw err;
    }
}

export default pool;
