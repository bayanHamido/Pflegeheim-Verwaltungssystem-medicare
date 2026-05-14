/*
 * Datei: authPflegekraft.js
 * Steuert die Authentifizierung der Pflegekraft in das System.
 */

import LocalStrategy from 'passport-local';
import { query } from '../database/psql.js';
import { compare } from 'bcryptjs';
import passport from 'passport';

export const pflegekraft = new LocalStrategy(
    { usernameField: 'name' },
    async (name, password, done) => {
        try {
            const [login, id] = name.split('#');

            const result = await query('SELECT * FROM pflegekraft WHERE name = $1 AND pkid = $2', [
                login,
                id,
            ]);

            if (!id) {
                return done(null, false, {
                    message: 'Benutzername unvollständig!',
                });
            }

            if (result.rows.length === 0) {
                return done(null, false, {
                    message: 'Name nicht im System vorhanden!',
                });
            }

            const user = result.rows[0];
            const isMatch = await compare(password, user.password);

            // Zuweisung der Rolle und ID zum User
            if (isMatch) {
                user.id = user.pkid;
                user.role = 'pflegekraft';
                return done(null, user);
            } else {
                return done(null, false, {
                    message: 'Das Password ist nicht korrekt!',
                });
            }
        } catch (err) {
            return done(err);
        }
    }
);
passport.use('pflegekraft-login', pflegekraft);
