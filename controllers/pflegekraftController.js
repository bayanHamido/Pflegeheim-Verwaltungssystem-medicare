/*
 * Datei: pflegekraftController.js
 * Steuerfunktionen für alle Zugriffe auf Pflegekraftdaten.
 * Rendered notwendige Seiten für den User.
 */

import asyncHandler from 'express-async-handler';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import {
    createPflegekraft,
    deletePflegekraft,
    getCount,
    getPflegeheimListe,
    getPflegekraftDetails,
    getPflegekraftListe,
    getRoleById,
    updatePflegekraft,
} from '../database/psqlFunctions.js';

// Vollständige Pflegekraftliste
export const pflegekraftListe = asyncHandler(async (req, res) => {
    // Pagination
    const limit = 10;
    const currentPage = parseInt(req.query.page) || 1;
    const offset = (currentPage - 1) * limit;

    const pflegekraft = await getPflegekraftListe(limit, offset);
    const cntPflegekraft = await getCount('pflegekraft');
    const numPflegekraft = parseInt(cntPflegekraft.count);

    const numPages = Math.ceil(numPflegekraft / limit);

    res.render('pflegekraftListe', {
        pflegekraft: pflegekraft,
        currentPage,
        numPages,
        user: req.user,
    });
});

export const pflegekraftDetails = asyncHandler(async (req, res) => {
    const pkid = req.params.id;

    if (req.user.role !== 'verwaltung') {
        req.flash('error', 'Zugriff verweigert.');
        return res.redirect('/');
    }

    const pflegekraft = await getPflegekraftDetails(pkid);
    if (!pflegekraft) {
        req.flash('error', 'Pflegekraft nicht gefunden');
        return res.redirect(req.get('Referer') || '/');
    }

    res.render('pflegekraftDetails', {
        pflegekraft,
        user: req.user,
    });
});

export const pflegekraftCreateGet = asyncHandler(async (req, res) => {
    const pflegeheime = await getPflegeheimListe();

    res.render('pflegekraftErstellen', {
        formAction: '/pflegekraft/create',
        pflegeheime,
    });
});

export const pflegekraftCreatePost = [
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
    body('phid').trim().isLength({ min: 1 }).escape(),

    // Erstellung
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);

        const pflegekraft = {
            vorname: req.body.vorname,
            name: req.body.name,
            geburtsdatum: req.body.geburtsdatum,
            phid: parseInt(req.body.phid, 10),
            passwort: req.body.passwort,
        };

        // Validierung fehlgeschlagen
        if (!errors.isEmpty()) {
            const messages = errors.array().map((err) => err.msg);
            req.flash('error', messages);

            const pflegeheime = await getPflegeheimListe();

            return res.render('pflegekraftErstellen', {
                formAction: '/pflegekraft/create',
                pflegekraft,
                pflegeheime,
            });
        }
        const hash = await bcrypt.hash(pflegekraft.passwort, 10);
        await createPflegekraft(
            pflegekraft.vorname,
            pflegekraft.name,
            pflegekraft.geburtsdatum,
            pflegekraft.phid,
            hash
        );
        req.flash('success', 'Pflegekraft erfolgreich erstellt');
        res.redirect('/pflegekraft');
    }),
];

// Bearbeiten Seite mit Datenbank Daten füllen
export const pflegekraftUpdateGet = asyncHandler(async (req, res) => {
    const pkid = req.params.id;
    const pflegeheime = await getPflegeheimListe();
    const pflegekraft = await getRoleById('pflegekraft', pkid);

    if (!pkid) {
        return res.status(400).send('Pflegekraft-ID fehlt');
    }

    if (!pflegekraft) {
        return res.status(404).send('Pflegekraft nicht gefunden');
    }

    if (pflegekraft && pflegekraft.geburtsdatum) {
        pflegekraft.geburtsdatum = pflegekraft.geburtsdatum.toISOString().slice(0, 10);
    }

    res.render('pflegekraftErstellen', {
        formAction: `/pflegekraft/update/${pkid}`,
        pflegekraft,
        pflegeheime,
    });
});

export const pflegekraftUpdatePost = [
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
        const pkid = req.params.id;
        const existingPflegekraft = await getRoleById('pflegekraft', pkid);

        if (!existingPflegekraft) {
            return res.status(404).send('Pflegekraft nicht gefunden');
        }

        const pflegekraft = {
            vorname: req.body.vorname,
            name: req.body.name,
            geburtsdatum: req.body.geburtsdatum,
            passwort: existingPflegekraft.password,
            phid: parseInt(req.body.phid, 10),
        };

        if (req.body.passwort && req.body.passwort.trim() !== '') {
            pflegekraft.passwort = await bcrypt.hash(req.body.passwort, 10);
        }

        // Validierung fehlgeschlagen
        if (!errors.isEmpty()) {
            const messages = errors.array().map((err) => err.msg);
            req.flash('error', messages);

            return res.render('pflegekraftErstellen', {
                formAction: `/pflegekraft/update/${pkid}`,
                pflegekraft,
            });
        }

        await updatePflegekraft(
            pflegekraft.vorname,
            pflegekraft.name,
            pflegekraft.geburtsdatum,
            pflegekraft.phid,
            pflegekraft.passwort,
            pkid
        );
        req.flash('success', 'Pflegekraft erfolgreich bearbeitet');
        res.redirect('/pflegekraft');
    }),
];

// Delete-Bestätigungsseite mit Daten
export const pflegekraftDeleteGet = asyncHandler(async (req, res) => {
    const pkid = req.params.id;
    const pflegekraft = await getRoleById('pflegekraft', pkid);
    pflegekraft.geburtsdatum = pflegekraft.geburtsdatum.toISOString().slice(0, 10);

    if (!pkid) {
        return res.status(400).send('Pflegekraft-ID fehlt');
    }

    if (!pflegekraft) {
        return res.status(404).send('Pflegekraft nicht gefunden');
    }

    res.render('pflegekraftLöschen', {
        pflegekraft,
    });
});

export const pflegekraftDeletePost = asyncHandler(async (req, res) => {
    const pkid = req.params.id;

    if (!pkid) {
        return res.status(400).send('Pflegekraft-ID fehlt');
    }

    await deletePflegekraft(pkid);
    req.flash('success', 'Pflegekraft erfolgreich gelöscht');
    res.redirect('/pflegekraft');
});
