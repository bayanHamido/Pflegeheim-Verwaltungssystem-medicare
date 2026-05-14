/*
 * Datei: pflegekraftRouter.js
 * Bestimmt die Controller Funktion die ausgeführt werden soll, basierend auf
 * aktuellem Pfad. Bindet außerdem die Rollen Authentifizierung ein.
 * Basepath: /pflegekraft
 */

import express from 'express';
import { ensureRole } from '../auth/ensureRole.js';
import {
    pflegekraftCreateGet,
    pflegekraftCreatePost,
    pflegekraftDeleteGet,
    pflegekraftDeletePost,
    pflegekraftDetails,
    pflegekraftListe,
    pflegekraftUpdateGet,
    pflegekraftUpdatePost,
} from '../controllers/pflegekraftController.js';

const pflegekraftRouter = express.Router();

pflegekraftRouter.get('/', ensureRole('verwaltung'), pflegekraftListe);

pflegekraftRouter.get('/detail/:id', ensureRole('verwaltung'), pflegekraftDetails);

pflegekraftRouter.get('/create', ensureRole('verwaltung'), pflegekraftCreateGet);

pflegekraftRouter.post('/create', ensureRole('verwaltung'), pflegekraftCreatePost);

pflegekraftRouter.get('/update/:id', ensureRole('verwaltung'), pflegekraftUpdateGet);

pflegekraftRouter.post('/update/:id', ensureRole('verwaltung'), pflegekraftUpdatePost);

pflegekraftRouter.get('/delete/:id', ensureRole('verwaltung'), pflegekraftDeleteGet);

pflegekraftRouter.post('/delete/:id', ensureRole('verwaltung'), pflegekraftDeletePost);

export default pflegekraftRouter;
