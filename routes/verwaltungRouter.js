/*
 * Datei: verwaltungRouter.js
 * Bestimmt die Controller Funktion die ausgeführt werden soll, basierend auf
 * aktuellem Pfad. Bindet außerdem die Rollen Authentifizierung ein.
 * Basepath: /verwaltung
 */

import express from 'express';
import { ensureRole } from '../auth/ensureRole.js';
import {
    verwaltungCreateGet,
    verwaltungCreatePost,
    verwaltungDeleteGet,
    verwaltungDeletePost,
    verwaltungDetails,
    verwaltungListe,
    verwaltungUpdateGet,
    verwaltungUpdatePost,
} from '../controllers/verwaltungController.js';

const verwaltungRouter = express.Router();

verwaltungRouter.get('/', ensureRole('verwaltung'), verwaltungListe);

verwaltungRouter.get('/detail/:id', ensureRole('verwaltung'), verwaltungDetails);

verwaltungRouter.get('/create', ensureRole('verwaltung'), verwaltungCreateGet);

verwaltungRouter.post('/create', ensureRole('verwaltung'), verwaltungCreatePost);

verwaltungRouter.get('/update/:id', ensureRole('verwaltung'), verwaltungUpdateGet);

verwaltungRouter.post('/update/:id', ensureRole('verwaltung'), verwaltungUpdatePost);

verwaltungRouter.get('/delete/:id', ensureRole('verwaltung'), verwaltungDeleteGet);

verwaltungRouter.post('/delete/:id', ensureRole('verwaltung'), verwaltungDeletePost);

export default verwaltungRouter;
