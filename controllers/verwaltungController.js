/*
 * Datei: verwaltungController.js
 * Steuerfunktionen für alle Zugriffe auf Verwaltungsdaten.
 * Rendered notwendige Seiten für den User.
 */

import asyncHandler from 'express-async-handler';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import {
    createVerwaltung,
    deleteVerwaltung,
    getCount,
    getRoleById,
    getVerwaltungListe,
    updateVerwaltung,
} from '../database/psqlFunctions.js';

// Vollständige Verwaltungsliste
export const verwaltungListe = asyncHandler(async (req, res) => {
    // Pagination
    const limit = 10;
    const currentPage = parseInt(req.query.page) || 1;
    const offset = (currentPage - 1) * limit;

    const verwaltung = await getVerwaltungListe(limit, offset);
    const cntVerwaltung = await getCount('verwaltung');
    const numVerwaltung = parseInt(cntVerwaltung.count);

    const numPages = Math.ceil(numVerwaltung / limit);

    res.render('verwaltungListe', {
        verwaltung: verwaltung,
        currentPage,
        numPages,
        user: req.user,
    });
});

export const verwaltungDetails = asyncHandler(async (req, res) => {
    const verwaltungId = req.params.id;

    if (!['pflegekraft', 'verwaltung', 'angehoerige'].includes(req.user.role)) {
        req.flash('error', 'Zugriff verweigert.');
        return res.redirect('/');
    }

    const verwaltung = await getRoleById('verwaltung', verwaltungId);
    if (!verwaltung) {
        req.flash('error', 'Verwaltung nicht gefunden');
        return res.redirect(req.get('Referer') || '/');
    }

    if (verwaltung && verwaltung.geburtsdatum) {
        verwaltung.geburtsdatum = verwaltung.geburtsdatum.toISOString().slice(0, 10);
    }

    res.render('verwaltungDetails', {
        verwaltung,
        user: req.user,
    });
});

export const verwaltungCreateGet = asyncHandler(async (req, res) => {
    res.render('verwaltungErstellen', {
        formAction: '/verwaltung/create',
    });
});

export const verwaltungCreatePost = [
    // Validation //
    body('vorname')
        .trim()
        .isLength({ min: 1 })
        .escape()
        .withMessage('Vorname muss angegeben werden'),
    body('name').trim().isLength({ min: 1 }).escape().withMessage('Name muss angegeben werden'),
    body('geburtsdatum', 'Ungültiges Datum').optional({ values: 'falsy' }).isISO8601(),
    body('passwort')
        .trim()
        .isLength({ min: 6 })
        .escape()
        .withMessage('Passwort muss mindestens 6 Zeichen beinhalten'),

    // Erstellung
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);

        const verwaltung = {
            vorname: req.body.vorname,
            name: req.body.name,
            geburtsdatum: req.body.geburtsdatum,
            passwort: req.body.passwort,
        };

        // Validierung fehlgeschlagen
        if (!errors.isEmpty()) {
            const messages = errors.array().map((err) => err.msg);
            req.flash('error', messages);

            return res.render('verwaltungErstellen', {
                formAction: '/verwaltung/create',
                verwaltung,
            });
        }
        const hash = await bcrypt.hash(verwaltung.passwort, 10);
        await createVerwaltung(verwaltung.vorname, verwaltung.name, verwaltung.geburtsdatum, hash);
        req.flash('success', 'Verwaltung erfolgreich erstellt');
        res.redirect('/verwaltung');
    }),
];

// Bearbeiten-Seite mit Daten der Datenbank füllen
export const verwaltungUpdateGet = asyncHandler(async (req, res) => {
    const vid = req.params.id;

    const verwaltung = await getRoleById('verwaltung', vid);

    if (!vid) {
        return res.status(400).send('Verwaltung-ID fehlt');
    }

    if (!verwaltung) {
        return res.status(404).send('Verwaltung nicht gefunden');
    }

    if (verwaltung && verwaltung.geburtsdatum) {
        verwaltung.geburtsdatum = verwaltung.geburtsdatum.toISOString().slice(0, 10);
    }

    res.render('verwaltungErstellen', {
        formAction: `/verwaltung/update/${vid}`,
        verwaltung,
    });
});

export const verwaltungUpdatePost = [
    // Validation //
    body('vorname')
        .trim()
        .isLength({ min: 1 })
        .escape()
        .withMessage('Vorname muss angegeben werden'),
    body('name').trim().isLength({ min: 1 }).escape().withMessage('Name muss angegeben werden'),
    body('geburtsdatum', 'Ungültiges Datum').optional({ values: 'falsy' }).isISO8601(),
    body('passwort', 'Ungültiges Passwort')
        .optional({ checkFalsy: true })
        .trim()
        .isLength({ min: 6 })
        .escape(),

    // Erstellung
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        const vid = req.params.id;
        const existingVerwaltung = await getRoleById('verwaltung', vid);

        if (!existingVerwaltung) {
            return res.status(404).send('Verwaltung nicht gefunden');
        }

        const verwaltung = {
            vorname: req.body.vorname,
            name: req.body.name,
            geburtsdatum: req.body.geburtsdatum,
            passwort: existingVerwaltung.password,
        };

        if (req.body.passwort && req.body.passwort.trim() !== '') {
            verwaltung.passwort = await bcrypt.hash(req.body.passwort, 10);
        }

        // Validierung fehlgeschlagen
        if (!errors.isEmpty()) {
            const messages = errors.array().map((err) => err.msg);
            req.flash('error', messages);

            return res.render('verwaltungErstellen', {
                formAction: `/verwaltung/update/${vid}`,
                verwaltung,
            });
        }

        await updateVerwaltung(
            verwaltung.vorname,
            verwaltung.name,
            verwaltung.geburtsdatum,
            verwaltung.passwort,
            vid
        );
        req.flash('success', 'Verwaltung erfolgreich bearbeitet');
        res.redirect('/verwaltung');
    }),
];

export const verwaltungDeleteGet = asyncHandler(async (req, res) => {
    const vid = req.params.id;
    const verwaltung = await getRoleById('verwaltung', vid);
    verwaltung.geburtsdatum = verwaltung.geburtsdatum.toISOString().slice(0, 10);

    if (!vid) {
        return res.status(400).send('Verwaltung-ID fehlt');
    }

    if (!verwaltung) {
        return res.status(404).send('Verwaltung nicht gefunden');
    }

    res.render('verwaltungLöschen', {
        verwaltung,
    });
});

export const verwaltungDeletePost = asyncHandler(async (req, res) => {
    const vid = req.params.id;

    if (!vid) {
        return res.status(400).send('Verwaltung-ID fehlt');
    } else if (vid === '1') {
        req.flash('error', 'Admin darf nicht gelöscht werden!');
        return res.redirect(`/verwaltung/detail/${vid}`);
    }

    await deleteVerwaltung(vid);
    req.flash('success', 'Verwaltung erfolgreich gelöscht');
    res.redirect('/verwaltung');
});
