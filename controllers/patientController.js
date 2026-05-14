/*
 * Datei: patientController.js
 * Steuerfunktionen für alle Zugriffe auf Patientendaten.
 * Rendered notwendige Seiten für den User.
 */

import asyncHandler from 'express-async-handler';
import {
    createPatient,
    deletePatient,
    getPatientCount,
    getPatientCountByID,
    getPatientDataById,
    getPatientList,
    getPatientListByID,
    getPflegeheimListe,
    getRoleById,
    updatePatient,
} from '../database/psqlFunctions.js';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';

// Vollständige Patientenliste
export const patientList = asyncHandler(async (req, res) => {
    // Pagination
    const limit = 10;
    const currentPage = parseInt(req.query.page) || 1;
    const offset = (currentPage - 1) * limit;

    const patients = await getPatientList(limit, offset);
    const cntPatients = await getPatientCount();
    const numPatients = parseInt(cntPatients.count);

    const numPages = Math.ceil(numPatients / limit);

    res.render('patientList', {
        patients: patients,
        currentPage,
        numPages,
        user: req.user,
    });
});

// Begrenzte Patientenliste, nur Patienten von bestimmter Pflegekraft
export const patientPkList = asyncHandler(async (req, res) => {
    // Pagination
    const limit = 10;
    const currentPage = parseInt(req.query.page) || 1;
    const offset = (currentPage - 1) * limit;

    const patients = await getPatientListByID(req.user.id, limit, offset);
    const cntPatients = await getPatientCountByID(req.user.id);
    const numPatients = parseInt(cntPatients.count);
    const numPages = Math.ceil(numPatients / limit);

    res.render('patientList', {
        patients: patients,
        currentPage,
        numPages,
        user: req.user,
    });
});

export const patientDetails = asyncHandler(async (req, res) => {
    const patientId = req.params.id;

    if (!['pflegekraft', 'verwaltung', 'angehoerige'].includes(req.user.role)) {
        req.flash('error', 'Zugriff verweigert.');
        return res.redirect('/');
    }

    const patient = await getPatientDataById(patientId);
    if (!patient) {
        req.flash('error', 'Patient nicht gefunden');
        return res.redirect(req.get('Referer') || '/');
    }

    res.render('patientDetails', {
        patient,
        user: req.user,
    });
});

export const patientCreateGet = asyncHandler(async (req, res) => {
    const pflegeheime = await getPflegeheimListe();

    res.render('patientErstellen', {
        formAction: '/patient/create',
        pflegeheime,
    });
});

export const patientCreatePost = [
    // Validation
    body('vorname')
        .trim()
        .isLength({ min: 1 })
        .escape()
        .withMessage('Vorname muss angegeben werden'),
    body('name').trim().isLength({ min: 1 }).escape().withMessage('Name muss angegeben werden'),
    body('geburtsdatum', 'Ungültiges Datum').optional({ values: 'falsy' }).isISO8601(),
    body('raumnummer', 'Ungültige Raumnummer').trim().isLength({ min: 1 }).escape().isNumeric(),
    body('passwort')
        .trim()
        .isLength({ min: 6 })
        .escape()
        .withMessage('Passwort muss mindestens 6 Zeichen beinhalten'),
    body('phid').trim().isLength({ min: 1 }).escape(),

    // Erstellung
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);

        const patient = {
            vorname: req.body.vorname,
            name: req.body.name,
            geburtsdatum: req.body.geburtsdatum,
            phid: parseInt(req.body.phid, 10),
            raumnummer: req.body.raumnummer,
            passwort: req.body.passwort,
        };

        // Validation fehlgeschlagen, lade Seite erneut
        if (!errors.isEmpty()) {
            const messages = errors.array().map((err) => err.msg);
            req.flash('error', messages);

            const pflegeheime = await getPflegeheimListe();

            return res.render('patientErstellen', {
                formAction: '/patient/create',
                pflegeheime,
                patient,
            });
        }
        const hash = await bcrypt.hash(patient.passwort, 10);
        await createPatient(
            patient.vorname,
            patient.name,
            patient.geburtsdatum,
            patient.raumnummer,
            patient.phid,
            hash
        );
        req.flash('success', 'Patient erfolgreich erstellt');
        res.redirect('/patient');
    }),
];

// Patient bearbeiten, liefert Bearbeiten-Seite mit Daten aus der Datenbank
export const patientUpdateGet = asyncHandler(async (req, res) => {
    const pid = req.params.id;

    const pflegeheime = await getPflegeheimListe();
    const patient = await getRoleById('patient', pid);

    if (!pid) {
        return res.status(400).send('Patienten-ID fehlt');
    }

    if (!patient) {
        return res.status(404).send('Patient nicht gefunden');
    }

    if (patient && patient.geburtsdatum) {
        patient.geburtsdatum = patient.geburtsdatum.toISOString().slice(0, 10);
    }

    res.render('patientErstellen', {
        formAction: `/patient/update/${patient.pid}`,
        pflegeheime,
        patient,
    });
});

export const patientUpdatePost = [
    // Validation //
    body('vorname')
        .trim()
        .isLength({ min: 1 })
        .escape()
        .withMessage('Vorname muss angegeben werden'),
    body('name').trim().isLength({ min: 1 }).escape().withMessage('Name muss angegeben werden'),
    body('geburtsdatum', 'Ungültiges Datum').optional({ values: 'falsy' }).isISO8601(),
    body('raumnummer', 'Ungültige Raumnummer').trim().isLength({ min: 1 }).escape().isNumeric(),
    body('passwort', 'Ungültiges Passwort')
        .optional({ checkFalsy: true })
        .trim()
        .isLength({ min: 6 })
        .escape(),
    body('phid').trim().isLength({ min: 1 }).escape(),

    // Erstellung
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        const pid = req.params.id;
        const existingPatient = await getRoleById('patient', pid);

        if (!existingPatient) {
            return res.status(404).send('Patient nicht gefunden');
        }

        const patient = {
            vorname: req.body.vorname,
            name: req.body.name,
            geburtsdatum: req.body.geburtsdatum,
            phid: parseInt(req.body.phid, 10),
            raumnummer: req.body.raumnummer,
            passwort: existingPatient.password,
        };

        if (req.body.passwort && req.body.passwort.trim() !== '') {
            patient.passwort = await bcrypt.hash(req.body.passwort, 10);
        }

        // Validation fehlgeschlagen, lade Seite erneut
        if (!errors.isEmpty()) {
            const messages = errors.array().map((err) => err.msg);
            req.flash('error', messages);

            const pflegeheime = await getPflegeheimListe();

            return res.render('patientErstellen', {
                formAction: `/patient/update/${pid}`,
                pflegeheime,
                patient,
            });
        }

        await updatePatient(
            patient.vorname,
            patient.name,
            patient.geburtsdatum,
            patient.raumnummer,
            patient.phid,
            patient.passwort,
            pid
        );
        req.flash('success', 'Patient erfolgreich bearbeitet');
        res.redirect('/patient');
    }),
];

// Delete Bestätigung, läd Seite mit Informationen des Patienten
export const patientDeleteGet = asyncHandler(async (req, res) => {
    const pid = req.params.id;
    const patient = await getRoleById('patient', pid);
    patient.geburtsdatum = patient.geburtsdatum.toISOString().slice(0, 10);

    if (!pid) {
        return res.status(400).send('Patienten-ID fehlt');
    }

    if (!patient) {
        return res.status(404).send('Patient nicht gefunden');
    }

    res.render('patientLöschen', {
        patient,
    });
});

export const patientDeletePost = asyncHandler(async (req, res) => {
    const pid = req.params.id;

    if (!pid) {
        return res.status(400).send('Patienten-ID fehlt');
    }

    await deletePatient(pid);
    req.flash('success', 'Patient erfolgreich gelöscht');
    res.redirect('/patient');
});
