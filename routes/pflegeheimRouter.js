/*
 * Datei: pflegeheimRouter.js
 * Bestimmt die Controller Funktion die ausgeführt werden soll, basierend auf
 * aktuellem Pfad. Bindet außerdem die Rollen Authentifizierung ein.
 * Basepath: /pflegeheim
 */

import express from 'express';
import { ensureRole } from '../auth/ensureRole.js';
import {
    pflegeheimCreateGet,
    pflegeheimCreatePost,
    pflegeheimDeleteGet,
    pflegeheimDeletePost,
    pflegeheimDetails,
    pflegeheimListe,
    pflegeheimUpdateGet,
    pflegeheimUpdatePost,
} from '../controllers/pflegeheimController.js';

const pflegeheimRouter = express.Router();

pflegeheimRouter.get('/', ensureRole('verwaltung'), pflegeheimListe);

pflegeheimRouter.get('/detail/:id', ensureRole('verwaltung'), pflegeheimDetails);

pflegeheimRouter.get('/create', ensureRole('verwaltung'), pflegeheimCreateGet);

pflegeheimRouter.post('/create', ensureRole('verwaltung'), pflegeheimCreatePost);

pflegeheimRouter.get('/update/:id', ensureRole('verwaltung'), pflegeheimUpdateGet);

pflegeheimRouter.post('/update/:id', ensureRole('verwaltung'), pflegeheimUpdatePost);

pflegeheimRouter.get('/delete/:id', ensureRole('verwaltung'), pflegeheimDeleteGet);

pflegeheimRouter.post('/delete/:id', ensureRole('verwaltung'), pflegeheimDeletePost);

export default pflegeheimRouter;
