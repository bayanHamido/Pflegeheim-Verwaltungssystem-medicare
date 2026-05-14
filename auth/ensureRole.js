/*
 * Datei: ensureRole.js
 * Middleware Funktionen zur Zugriffsbeschränkung. Begrenzt den Zugriff auf die
 * Anwendung auf authentifizierte User oder auf bestimmte Rollen.
 */

export function ensureRole(role) {
    return (req, res, next) => {
        if (req.isAuthenticated() && req.user.role === role) {
            return next();
        }
        req.flash('error', 'Sie haben keinen Zugriff auf diese Seite!');
        res.redirect('/');
    };
}

export function ensureAuth() {
    return (req, res, next) => {
        if (req.isAuthenticated()) {
            return next();
        }
        req.flash('error', 'Sie haben keinen Zugriff auf diese Seite!');
        res.redirect('/');
    };
}
