/*
 * Datei: pflegeheimController.js
 * Steuerfunktionen für alle Zugriffe auf Pflegeheimdaten.
 * Rendered notwendige Seiten für den User.
 */

import asyncHandler from 'express-async-handler';
import { body, validationResult } from 'express-validator';
import {
    createPflegeheim,
    deletePflegeheim,
    getPflegeheimCount,
    getPflegeheimListe,
    getRoleById,
    updatePflegeheim,
} from '../database/psqlFunctions.js';

// Vollständige Pflegeheimliste
export const pflegeheimListe = asyncHandler(async (req, res) => {
    // Pagination
    const limit = 10;
    const currentPage = parseInt(req.query.page) || 1;
    const offset = (currentPage - 1) * limit;

    const pflegeheime = await getPflegeheimListe(limit, offset);
    const cntPflegeheime = await getPflegeheimCount();
    const numPflegeheime = parseInt(cntPflegeheime.count);

    const numPages = Math.ceil(numPflegeheime / limit);

    res.render('pflegeheimListe', {
        pflegeheime: pflegeheime,
        currentPage,
        numPages,
        user: req.user,
    });
});

export const pflegeheimDetails = asyncHandler(async (req, res) => {
    const pflegeheimId = req.params.id;

    if (req.user.role !== 'verwaltung') {
        req.flash('error', 'Zugriff verweigert.');
        return res.redirect('/');
    }

    const pflegeheim = await getRoleById('pflegeheim', pflegeheimId);
    if (!pflegeheim) {
        req.flash('error', 'Pflegeheim nicht gefunden');
        return res.redirect(req.get('Referer') || '/');
    }

    res.render('pflegeheimDetails', {
        pflegeheim,
    });
});

export const pflegeheimCreateGet = asyncHandler(async (req, res) => {
    res.render('pflegeheimErstellen', {
        formAction: '/pflegeheim/create',
    });
});

export const pflegeheimCreatePost = [
    // Validation //
    body('name').trim().isLength({ min: 1 }).escape().withMessage('Name muss angegeben werden'),
    body('ort', 'Ungültiger Ort').trim().isLength({ min: 1 }).escape(),

    // Erstellung
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);

        const pflegeheim = {
            name: req.body.name,
            ort: req.body.ort,
        };

        // Validierung fehlgeschlagen
        if (!errors.isEmpty()) {
            const messages = errors.array().map((err) => err.msg);
            req.flash('error', messages);

            return res.render('pflegeheimErstellen', {
                formAction: '/pflegeheim/create',
                pflegeheim,
            });
        }

        await createPflegeheim(pflegeheim.name, pflegeheim.ort);
        req.flash('success', 'Pflegeheim erfolgreich erstellt');
        res.redirect('/pflegeheim');
    }),
];

// Liefert Bearbeiten Seite mit Daten aus der Datenbank aus
export const pflegeheimUpdateGet = asyncHandler(async (req, res) => {
    const phid = req.params.id;

    const pflegeheim = await getRoleById('pflegeheim', phid);

    if (!phid) {
        return res.status(400).send('Pflegeheim-ID fehlt');
    }

    if (!pflegeheim) {
        return res.status(404).send('Pflegeheim nicht gefunden');
    }

    res.render('pflegeheimErstellen', {
        formAction: `/pflegeheim/update/${pflegeheim.phid}`,
        pflegeheim,
    });
});

export const pflegeheimUpdatePost = [
    // Validation //
    body('name').trim().isLength({ min: 1 }).escape().withMessage('Name muss angegeben werden'),
    body('ort', 'Ungültiger Ort').trim().isLength({ min: 1 }).escape(),

    // Erstellung
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        const phid = req.params.id;
        const existingPflegeheim = await getRoleById('pflegeheim', phid);

        if (!existingPflegeheim) {
            return res.status(404).send('Patient nicht gefunden');
        }

        const pflegeheim = {
            name: req.body.name,
            ort: req.body.ort,
        };

        // Validierung fehlgeschlagen
        if (!errors.isEmpty()) {
            const messages = errors.array().map((err) => err.msg);
            req.flash('error', messages);

            return res.render('pflegeheimErstellen', {
                formAction: `/pflegeheim/update/${phid}`,
                pflegeheim,
            });
        }

        await updatePflegeheim(pflegeheim.name, pflegeheim.ort, phid);
        req.flash('success', 'Pflegeheim erfolgreich bearbeitet');
        res.redirect('/pflegeheim');
    }),
];

// Delete Bestätigung-Seite gefüllt mit Informationen über das Pflegeheim
export const pflegeheimDeleteGet = asyncHandler(async (req, res) => {
    const phid = req.params.id;
    const pflegeheim = await getRoleById('pflegeheim', phid);

    if (!phid) {
        return res.status(400).send('Pflegeheim-ID fehlt');
    }

    if (!pflegeheim) {
        return res.status(404).send('Pflegeheim nicht gefunden');
    }

    res.render('pflegeheimLöschen', {
        pflegeheim,
    });
});

export const pflegeheimDeletePost = asyncHandler(async (req, res) => {
    const phid = req.params.id;

    if (!phid) {
        return res.status(400).send('Pflegeheim-ID fehlt');
    }

    await deletePflegeheim(phid);
    req.flash('success', 'Pflegeheim erfolgreich gelöscht');
    res.redirect('/pflegeheim');
});
