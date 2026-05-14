/*
 * Datei: dashboardRouter.js
 * Bestimmt die Controller Funktion die ausgeführt werden soll, basierend auf
 * aktuellem Pfad.
 * Basepath: /dashboard
 */

import { ensureRole } from '../auth/ensureRole.js';
import express from 'express';
import { dashboardPflegekraft, dashboardVerwaltung } from '../controllers/dashboardController.js';

const dashboardRouter = express.Router();

// Pfleger Landing Page
dashboardRouter.get('/pflegekraft', ensureRole('pflegekraft'), dashboardPflegekraft);

// Verwaltung Landing Page
dashboardRouter.get('/verwaltung', ensureRole('verwaltung'), dashboardVerwaltung);

// Angehoerige Landing Page
dashboardRouter.get('/patient', ensureRole('angehoerige'), (req, res) => {
    res.redirect(`/patient/detail/${req.user.id}`);
});

export default dashboardRouter;
