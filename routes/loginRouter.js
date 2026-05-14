/*
 * Datei: loginRouter.js
 * Steuert den Login der Rollen. Setzt Angehoerige auf die Daten der Patienten.
 * Basepath: /login
 */

import express from 'express';
import passport from 'passport';

const loginRouter = express.Router();

// Login Seite //
loginRouter.get('/', (req, res) => res.render('login'));

// Rollen Login //
loginRouter.post('/:role', (req, res, next) => {
    const { role } = req.params;

    const validRoles = {
        angehoerige: 'patient',
        verwaltung: 'verwaltung',
        pflegekraft: 'pflegekraft',
    };

    // Prüfe ob Rolle Existiert
    if (!Object.keys(validRoles).includes(role)) {
        return res.status(400).send('Ungültige Rolle');
    }

    // Passport authentifizieren für jede Rolle und weiterleiten auf korrekte Seiten
    passport.authenticate(`${role}-login`, {
        successRedirect: `/dashboard/${validRoles[role]}`,
        failureRedirect: '/login',
        failureFlash: true,
    })(req, res, next);
});

// Logout Route //
loginRouter.get('/logout', (req, res, next) => {
    req.logout(function (err) {
        if (err) {
            return next(err);
        }
        req.flash('success', 'You are logged out');
        res.redirect('/');
    });
});

export default loginRouter;
