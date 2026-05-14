/*
 * Datei: psqlFunctions.js
 * Enthält alle speziellen Zugriffsfunktionen auf die Datenbank.
 * Aufruf dieser Funktionen anstelle von "eigenen" Queries.
 */

import { query } from './psql.js';

// ALLGEMEIN //
export async function getRoleById(role, id) {
    const availRoles = {
        pflegekraft: { table: 'pflegekraft', column: 'pkid' },
        verwaltung: { table: 'verwaltung', column: 'vid' },
        patient: { table: 'patient', column: 'pid' },
        pflegeheim: { table: 'pflegeheim', column: 'phid' },
    };
    const config = availRoles[role];
    if (!config) {
        throw new Error('Ungültige Rolle');
    }

    const sql = `SELECT *
               FROM ${config.table}
               WHERE ${config.column} = $1`;
    const res = await query(sql, [id]);
    return res.rows[0] || null;
}

export async function getCount(entity) {
    const availEntities = ['patient', 'pflegeheim', 'pflegekraft', 'verwaltung'];

    if (!availEntities.includes(entity)) {
        throw new Error('Ungültige Entität');
    }

    const res = await query(`Select Count(*) FROM ${entity}`);
    return res.rows[0] || null;
}

// PATIENTEN //
export async function getPatientDataById(id) {
    const res = await query(
        'SELECT p.vorname, ' +
            'p.name, ' +
            "TO_CHAR(p.geburtsdatum, 'DD.MM.YYYY') AS geburtsdatum, " +
            'ph.name AS heimName, ' +
            'p.raumnummer, ' +
            'p.pid, ' +
            'g.temperatur, ' +
            'g.puls, ' +
            'g.b_systolisch, ' +
            'g.b_diastolisch ' +
            'FROM patient p ' +
            'JOIN gesundheitsparameter g ON p.pid = g.pid ' +
            'JOIN pflegeheim ph ON p.phid = ph.phid ' +
            'WHERE p.pid = $1',
        [id]
    );
    return res.rows[0] || null;
}

export async function getPatientList(limit, offset) {
    const res = await query(
        'SELECT ' +
            "pid, vorname, name, TO_CHAR(geburtsdatum, 'DD.MM.YYYY') AS geburtsdatum, raumnummer " +
            'FROM patient ' +
            'ORDER BY name, vorname ' +
            'Limit $1 ' +
            'Offset $2',
        [limit, offset]
    );
    return res.rows || null;
}

export async function getPatientListByID(id, limit, offset) {
    const res = await query(
        'SELECT ' +
            "pid, vorname, name, TO_CHAR(geburtsdatum, 'DD.MM.YYYY') AS geburtsdatum, raumnummer " +
            'FROM patient ' +
            'WHERE pkid = $1 ' +
            'ORDER BY name, vorname ' +
            'LIMIT $2 ' +
            'OFFSET $3',
        [id, limit, offset]
    );
    return res.rows || null;
}

export async function getPatientCountByID(id) {
    const res = await query('SELECT Count(*) FROM patient WHERE pkid = $1', [id]);
    return res.rows[0] || null;
}

export async function getPatientCount() {
    const res = await query('SELECT Count(*) FROM patient');
    return res.rows[0] || null;
}

export async function createPatient(vorname, name, geburtsdatum, raumnummer, phid, hashedPassword) {
    return query(
        'INSERT INTO patient (vorname, name, geburtsdatum, password, raumnummer, phid) VALUES ($1, $2, $3, $4, $5, $6)',
        [vorname, name, geburtsdatum, hashedPassword, raumnummer, phid]
    );
}

export async function updatePatient(
    vorname,
    name,
    geburtsdatum,
    raumnummer,
    phid,
    hashedPassword,
    pid
) {
    return query(
        'UPDATE patient SET vorname = $1, name = $2, geburtsdatum = $3, password = $4, raumnummer = $5, phid = $6 WHERE pid = $7',
        [vorname, name, geburtsdatum, hashedPassword, raumnummer, phid, pid]
    );
}
export async function deletePatient(id) {
    return query('DELETE FROM patient WHERE pid = $1', [id]);
}

// PFLEGEHEIM //
export async function getPflegeheimListe(limit = 0, offset = 0) {
    let res;
    if (limit !== 0 || offset !== 0) {
        res = await query('SELECT * FROM pflegeheim ORDER BY name, ort Limit $1 Offset $2', [
            limit,
            offset,
        ]);
    } else {
        res = await query('SELECT * FROM pflegeheim ORDER BY name, ort');
    }
    return res.rows || null;
}

export async function getPflegeheimCount() {
    const res = await query('SELECT ' + 'Count(*) ' + 'FROM pflegeheim ');
    return res.rows[0] || null;
}

export async function createPflegeheim(name, ort) {
    return query('INSERT INTO pflegeheim (name, ort) VALUES ($1, $2)', [name, ort]);
}

export async function updatePflegeheim(name, ort, phid) {
    return query('UPDATE pflegeheim SET name=$1, ort=$2 WHERE phid = $3', [name, ort, phid]);
}

export async function deletePflegeheim(id) {
    return query('DELETE FROM pflegeheim WHERE phid = $1', [id]);
}

// PFLEGEKRAFT //
export async function getPflegekraftListe(limit = 0, offset = 0) {
    let res;
    if (limit !== 0 || offset !== 0) {
        res = await query(
            "SELECT pkid, vorname, name, TO_CHAR(geburtsdatum, 'DD.MM.YYYY') " +
                'AS geburtsdatum ' +
                'FROM pflegekraft ' +
                'ORDER BY name, vorname ' +
                'Limit $1 ' +
                'Offset $2',
            [limit, offset]
        );
    } else {
        res = await query(
            "SELECT pkid, vorname, name, TO_CHAR(geburtsdatum, 'DD.MM.YYYY') " +
                'AS geburtsdatum ' +
                'FROM pflegekraft ' +
                'ORDER BY name, vorname'
        );
    }
    return res.rows || null;
}

export async function getPflegekraftDetails(id) {
    const result = await query(
        "SELECT pk.pkid, pk.vorname, pk.name, TO_CHAR(pk.geburtsdatum, 'DD.MM.YYYY') AS geburtsdatum, pk.phid, ph.name AS heimname " +
            'FROM pflegekraft pk JOIN pflegeheim ph ON pk.phid = ph.phid ' +
            'WHERE pk.pkid = $1',
        [id]
    );
    return result.rows[0] || null;
}

export async function createPflegekraft(vorname, name, geburtsdatum, phid, hashedPassword) {
    return query(
        'INSERT INTO pflegekraft (vorname, name, geburtsdatum, password, phid) VALUES ($1, $2, $3, $4, $5)',
        [vorname, name, geburtsdatum, hashedPassword, phid]
    );
}

export async function updatePflegekraft(vorname, name, geburtsdatum, phid, hashedPassword, pkid) {
    return query(
        'UPDATE pflegekraft SET vorname = $1, name = $2, geburtsdatum = $3, password = $4, phid = $5 WHERE pkid = $6',
        [vorname, name, geburtsdatum, hashedPassword, phid, pkid]
    );
}

export async function deletePflegekraft(id) {
    return query('DELETE FROM pflegekraft WHERE pkid = $1', [id]);
}

// VERWALTUNG //
export async function getVerwaltungListe(limit = 0, offset = 0) {
    let res;
    if (limit !== 0 || offset !== 0) {
        res = await query(
            "SELECT vid, vorname, name, TO_CHAR(geburtsdatum, 'DD.MM.YYYY') " +
                'AS geburtsdatum ' +
                'FROM verwaltung ' +
                'ORDER BY name, vorname ' +
                'Limit $1 ' +
                'Offset $2',
            [limit, offset]
        );
    } else {
        res = await query(
            "SELECT vid, vorname, name, TO_CHAR(geburtsdatum, 'DD.MM.YYYY') " +
                'AS geburtsdatum ' +
                'FROM verwaltung ' +
                'ORDER BY name, vorname'
        );
    }
    return res.rows || null;
}

export async function createVerwaltung(vorname, name, geburtsdatum, hashedPassword) {
    return query(
        'INSERT INTO verwaltung (vorname, name, geburtsdatum, password) VALUES ($1, $2, $3, $4)',
        [vorname, name, geburtsdatum, hashedPassword]
    );
}

export async function updateVerwaltung(vorname, name, geburtsdatum, hashedPassword, vid) {
    return query(
        'UPDATE verwaltung SET  vorname = $1, name = $2, geburtsdatum = $3, password = $4 WHERE vid = $5',
        [vorname, name, geburtsdatum, hashedPassword, vid]
    );
}

export async function deleteVerwaltung(id) {
    return query('DELETE FROM verwaltung WHERE vid = $1', [id]);
}

// GESUNDHEITSPARAMETER //
export async function updateGesundheitsparameter(diastolisch, systolisch, puls, temperatur, id) {
    return query(
        'UPDATE gesundheitsparameter SET b_diastolisch = $1, b_systolisch = $2, puls= $3, temperatur= $4 WHERE pid = $5',
        [diastolisch, systolisch, puls, temperatur, id]
    );
}

export async function reportKritischeParameter(id) {
    const res = await query(
        'SELECT p.pid, p.vorname, p.name ' +
            'FROM patient p ' +
            'JOIN gesundheitsparameter g ON p.pid = g.pid ' +
            'JOIN pflegekraft pk ON p.phid = pk.phid ' +
            'WHERE (g.b_systolisch < 90 OR g.b_systolisch > 180 ' +
            'OR g.b_diastolisch < 60 OR g.b_diastolisch > 110 ' +
            'OR g.temperatur < 35.0 OR g.temperatur > 39.0 ' +
            'OR g.puls < 40 OR g.puls > 130) ' +
            `AND pk.pkid = $1`,
        [id]
    );
    return res.rows || null;
}

// PFLEGEHEIM PFLEGEKRAFTMANGEL //
export async function pflegekraftMangel() {
    const res = await query(
        'SELECT ph.name, p.phid, COUNT(*) AS anzPatienten ' +
            'FROM patient p ' +
            'JOIN pflegeheim ph ON p.phid = ph.phid ' +
            'WHERE p.pkid IS NULL ' +
            'GROUP BY ph.name, p.phid;'
    );
    return res || null;
}
