/*
 * Datei: initDb.js
 * Script zur Initialisierung der Datenbank
 */

import fs from 'fs/promises';
import path from 'path';
import { pool } from '../database/psql.js';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runSqlFile(filename) {
    const sql = await fs.readFile(path.join(__dirname, filename), 'utf8');
    await pool.query(sql);
}

async function initDb() {
    await runSqlFile('../database/init.sql');
    await runSqlFile('../database/trigger.sql');
    console.log('DB initialisiert');
    process.exit(0);
}

initDb().catch((err) => {
    console.error(err);
    process.exit(1);
});
