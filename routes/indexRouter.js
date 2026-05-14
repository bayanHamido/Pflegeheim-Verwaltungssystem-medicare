/*
 * Datei: indexRouter.js
 * Bestimmt welche Seite als ersten von Nutzern aufgerufen wird. Leitet auf
 * Login weiter.
 * Basepath: /
 */

import express from 'express';

const indexRouter = express.Router();

// Login Page
indexRouter.get('/', (req, res) => {
    res.redirect('/login');
});

export default indexRouter;
