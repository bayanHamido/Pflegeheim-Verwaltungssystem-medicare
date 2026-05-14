/*
 * Datei: assignment.test.js
 * Jest Testfunktionen. Führt bestimmte Tests durch, um Datenbank Konsistenz
 * zu prüfen.
 */

import { Pool } from 'pg';
import { beforeAll, afterAll, describe, test, expect, beforeEach } from '@jest/globals';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import {
    createPatient,
    createPflegeheim,
    createPflegekraft,
    deletePflegekraft,
    getCount,
    reportKritischeParameter,
    updateGesundheitsparameter,
} from '../database/psqlFunctions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pool;

// Hilfsfunktion, um ein SQL-File über den Pool auszuführen
async function runSqlFile(filename) {
    const sql = await fs.readFile(path.join(__dirname, filename), 'utf8');
    await pool.query(sql);
}

beforeAll(async () => {
    // Pool holt sich die Verbindungsdaten aus deinen ENV-Variablen
    pool = new Pool({
        user: process.env.PGUSER,
        host: process.env.PGHOST,
        database: process.env.PGDATABASE,
        password: process.env.PGPASSWORD,
        port: Number(process.env.PGPORT),
    });

    // Schema und Trigger laden
    await runSqlFile('../database/init.sql');
    await runSqlFile('../database/trigger.sql');
});

afterAll(async () => {
    await pool.end();
});

beforeEach(async () => {
    // Alles leeren, damit jeder Test bei 0 startet
    await pool.query('TRUNCATE patient, pflegekraft, pflegeheim, gesundheitsparameter CASCADE');
});

describe('Patient-Pflegekraft-Zuweisung', () => {
    test('Pflegekraftkapazität: 1 Heim, 25 Patienten, 1 Pflegekraft → 24 zugewiesen, 1 frei', async () => {
        await createPflegeheim('H1', 'Ort');
        for (let i = 1; i <= 25; i++) {
            await createPatient(`V${i}`, `N${i}`, '2025-01-01', `${i}`, 1, `hash${i}`);
        }
        await createPflegekraft('PK', 'A', '2025-02-02', 1, 'h');

        const assigned = (await getCount('patient')).count;
        const free = (await pool.query('SELECT COUNT(*) FROM patient WHERE pkid IS NULL')).rows[0]
            .count;

        // 24 bekommen eine PK, also 1 Patient muss frei sein
        expect(Number(assigned)).toBe(25);
        expect(Number(free)).toBe(1);
    });

    test('Pflegekraft löschen → alle 25 Patienten frei', async () => {
        await createPflegeheim('H1', 'Ort');
        for (let i = 1; i <= 25; i++) {
            await createPatient(`V${i}`, `N${i}`, '2025-01-01', `${i}`, 2, `hash${i}`);
        }
        await createPflegekraft('PK', 'A', '2025-02-02', 2, 'h');

        // Pflegekraft entfernen
        await deletePflegekraft(2);

        const free = (await pool.query('SELECT COUNT(*) FROM patient WHERE pkid IS NULL')).rows[0]
            .count;
        expect(Number(free)).toBe(25);
    });

    test('Heimwechsel → alle bisherigen Patienten frei', async () => {
        await createPflegeheim('H1', 'Ort');
        await createPflegeheim('H2', 'Ort2');
        for (let i = 1; i <= 3; i++) {
            await createPatient(`V${i}`, `N${i}`, '2025-01-01', `${i}`, 3, `hash${i}`);
        }
        await createPflegekraft('PK', 'A', '2025-02-02', 3, 'h');

        // Heimwechsel
        await pool.query('UPDATE pflegekraft SET phid=4 WHERE pkid=3');

        const free = (await pool.query('SELECT COUNT(*) FROM patient WHERE pkid IS NULL')).rows[0]
            .count;
        expect(Number(free)).toBe(3);
    });

    test('Heim löschen → alle Patienten und PK weg', async () => {
        await createPflegeheim('H1', 'Ort');
        for (let i = 1; i <= 5; i++) {
            await createPatient(`V${i}`, `N${i}`, '2025-01-01', `${i}`, 5, `hash${i}`);
        }
        await createPflegekraft('PK', 'A', '2025-02-02', 5, 'h');

        // Lösche Heim
        await pool.query('DELETE FROM pflegeheim WHERE phid=5');

        const pCount = (await getCount('patient')).count;
        const kCount = (await getCount('pflegekraft')).count;
        expect(Number(pCount)).toBe(0);
        expect(Number(kCount)).toBe(0);
    });
});

describe('Kritische Gesundheitsparameter', () => {
    test('Ein Patient zählt als kritisch', async () => {
        await createPflegeheim('H1', 'Ort');

        await createPatient(`V`, `N`, '2025-01-01', `1`, 6, `h`);
        await createPflegekraft('PK', 'A', '2025-02-02', 6, 'h');
        await updateGesundheitsparameter(50, 200, 20, 45, 59);

        const krit = await reportKritischeParameter(5);
        expect(Array.isArray(krit)).toBe(true);
        expect(krit.length).toBe(1);
    });
});
