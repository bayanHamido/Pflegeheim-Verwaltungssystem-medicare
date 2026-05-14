/*
 * Datei: patientRouter.js
 * Bestimmt die Controller Funktion die ausgeführt werden soll, basierend auf
 * aktuellem Pfad. Bindet außerdem die Rollen Authentifizierung ein.
 * Basepath: /patient
 */

import express from 'express';
import { ensureAuth, ensureRole } from '../auth/ensureRole.js';
import {
    patientCreateGet,
    patientCreatePost,
    patientDeleteGet,
    patientDeletePost,
    patientDetails,
    patientUpdateGet,
    patientUpdatePost,
} from '../controllers/patientController.js';
import { patientenListe } from '../controllers/redirectController.js';
import { updateGesundheitParams } from '../controllers/gparamController.js';

const patientRouter = express.Router();

patientRouter.get('/', ensureAuth(), patientenListe);
patientRouter.get('/detail/:id', ensureAuth(), patientDetails);

patientRouter.get('/create', ensureRole('verwaltung'), patientCreateGet);
patientRouter.post('/create', ensureRole('verwaltung'), patientCreatePost);

patientRouter.get('/update/:id', ensureRole('verwaltung'), patientUpdateGet);
patientRouter.post('/update/:id', ensureRole('verwaltung'), patientUpdatePost);

patientRouter.get('/delete/:id', ensureRole('verwaltung'), patientDeleteGet);
patientRouter.post('/delete/:id', ensureRole('verwaltung'), patientDeletePost);

patientRouter.post('/update-gp/:id', ensureRole('pflegekraft'), updateGesundheitParams);

export default patientRouter;
