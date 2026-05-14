/*
 * Datei: redirectController.js
 * Leitet Verwaltung und Pflegekraft auf die ihre Patientenliste weiter.
 * Pflegekräfte haben nur eine begrenzte Anzahl an Patienten, die sie einsehen können
 */

import { patientList, patientPkList } from './patientController.js';

export const patientenListe = async (req, res, next) => {
    if (req.user.role === 'pflegekraft') {
        return patientPkList(req, res, next);
    } else if (req.user.role === 'verwaltung') {
        return patientList(req, res, next);
    } else {
        res.status(403).send('Zugriff verweigert');
    }
};
