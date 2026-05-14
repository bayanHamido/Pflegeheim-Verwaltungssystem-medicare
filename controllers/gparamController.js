/*
 * Datei: gparamController.js
 * Funktion zur Änderung der Patienten Gesundheitsparameter.
 * Prüft eingabe Werte auf Validität und meldet kritische Werte direkt als
 * Flash Message an den Nutzer.
 */

import asyncHandler from 'express-async-handler';
import { body, validationResult } from 'express-validator';
import { updateGesundheitsparameter } from '../database/psqlFunctions.js';

export const updateGesundheitParams = [
    body('puls', 'Nur gültige Pulswerte erlaubt').trim().isLength({ min: 1 }).escape().isNumeric(),
    body('blutdruck', 'Nur gültige Blutdruckwerte erlaubt').trim().isLength({ min: 1 }),
    body('temperatur', 'Nur gültige Temperaturwerte erlaubt')
        .trim()
        .isLength({ min: 1 })
        .escape()
        .isNumeric(),

    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        const pid = req.params.id;
        const [b_systolisch, b_diastolisch] = req.body.blutdruck.split('/').map(Number);

        const params = {
            puls: req.body.puls,
            b_systolisch,
            b_diastolisch,
            temperatur: req.body.temperatur,
        };

        if (!errors.isEmpty()) {
            const messages = errors.array().map((err) => err.msg);
            req.flash('error', messages);

            return res.redirect(`/patient/detail/${pid}`);
        }

        const kritischRange = {
            b_systolisch: [90, 180],
            b_diastolisch: [60, 110],
            temperatur: [35.0, 39.0],
            puls: [40, 130],
        };

        const kritisch = Object.entries(kritischRange).some(([key, [min, max]]) => {
            const val = params[key];
            return val < min || val > max;
        });

        if (kritisch) {
            req.flash('error', 'Gesundheitsparameter kritisch. Personal wird Informiert!');
        }

        await updateGesundheitsparameter(
            params.b_diastolisch,
            params.b_systolisch,
            params.puls,
            params.temperatur,
            pid
        );

        req.flash('success', 'Gesundheitsparameter gespeichert');
        res.redirect(`/patient/detail/${pid}`);
    }),
];
