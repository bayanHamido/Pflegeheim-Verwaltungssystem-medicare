/*
 * Datei: authAngehoerige.js
 * Steuert die Authentifizierung der Angehörigen in das System.
 */

import LocalStrategy from 'passport-local';
import { query } from '../database/psql.js';
import { compare } from 'bcryptjs';
import passport from 'passport';

export const angehoerige = new LocalStrategy(
    { usernameField: 'name' },
    async (name, password, done) => {
        try {
            const [login, id] = name.split('#');

            if (!id) {
                return done(null, false, {
                    message: 'Benutzername unvollständig!',
                });
            }

            const result = await query('SELECT * FROM patient WHERE name = $1 AND pid = $2', [
                login,
                id,
            ]);
            if (result.rows.length === 0) {
                return done(null, false, {
                    message: 'Name nicht im System vorhanden!',
                });
            }

            const user = result.rows[0];
            const isMatch = await compare(password, user.password);

            // Zuweisung der Rolle und ID zum User
            if (isMatch) {
                user.id = user.pid;
                user.role = 'angehoerige';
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
passport.use('angehoerige-login', angehoerige);
