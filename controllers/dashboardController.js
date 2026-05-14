/*
 * Datei: dashboardController.js
 * Enthält alle Controller-Funktionen für Dashboard Aufrufe. Dazu gehören
 * Verwaltung und Pflegekraft Dashboards.
 */

import asyncHandler from 'express-async-handler';
import { pflegekraftMangel, reportKritischeParameter } from '../database/psqlFunctions.js';

// Rendered das Dashboard mit allen kritischen Patienten im Pflegeheim der PK
export const dashboardPflegekraft = asyncHandler(async (req, res) => {
    const kritisch = await reportKritischeParameter(req.user.id);
    if (kritisch && Array.isArray(kritisch) && kritisch.length > 0) {
        const kritischeMsg = kritisch.map((row) => {
            return {
                text: `Patient ${row.vorname} ${row.name} hat kritische Gesundheitswerte.`,
                pid: row.pid,
            };
        });
        req.flash('critical', kritischeMsg);
    }
    res.render('dashboard', {
        userRole: req.user.role,
    });
});

// Verwaltung Dashboard mit Pflegeheimliste, bei denen Pflegekräfte fehlen
export const dashboardVerwaltung = asyncHandler(async (req, res) => {
    const result = await pflegekraftMangel();
    if (result.rows.length > 0) {
        const kritischeMsg = result.rows.map((row) => {
            return {
                text: `Pflegeheim ${row.name} hat nicht genügend Pflegekräfte. ${row.anzpatienten} Patienten ohne Betreuung.`,
                phid: row.phid,
            };
        });
        req.flash('critical', kritischeMsg);
    }
    res.render('dashboard', {
        userRole: req.user.role,
    });
});
