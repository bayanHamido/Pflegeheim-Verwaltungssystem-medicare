/*
 * Datei: passport.js
 * Speicherung des Nutzers in der Session
 */

import passport from 'passport';
import { query } from '../database/psql.js';
import './authVerwaltung.js';
import './authPflegekraft.js';
import './authAngehoerige.js';

passport.serializeUser((user, done) => {
    done(null, { id: user.id, role: user.role });
});

passport.deserializeUser(async (userInfo, done) => {
    const { id, role } = userInfo;
    try {
        let result;
        if (role === 'pflegekraft') {
            result = await query('SELECT * FROM pflegekraft WHERE pkid = $1', [id]);
        }
        if (role === 'verwaltung') {
            result = await query('SELECT * FROM verwaltung WHERE vid = $1', [id]);
        }
        if (role === 'angehoerige') {
            result = await query('SELECT * FROM patient WHERE pid = $1', [id]);
        }

        if (!result || result.rows.length === 0) {
            return done(null, false);
        }
        const user = result.rows[0];
        user.role = role;
        user.id = id;
        done(null, user);
    } catch (err) {
        done(err);
    }
});

export default passport;
