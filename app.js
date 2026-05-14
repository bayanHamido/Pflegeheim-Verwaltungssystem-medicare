/*
 * Datei: app.js
 * Startpunkt der Web-Anwendung.
 * Initialisiert alle notwendigen Module.
 */

import express from 'express';
import path from 'path';
import flash from 'express-flash';
import session from 'express-session';
import passport from './auth/passport.js';
import { fileURLToPath } from 'url';
import indexRouter from './routes/indexRouter.js';
import loginRouter from './routes/loginRouter.js';
import patientRouter from './routes/patientRouter.js';
import pflegeheimRouter from './routes/pflegeheimRouter.js';
import verwaltungRouter from './routes/verwaltungRouter.js';
import pflegekraftRouter from './routes/pflegekraftRouter.js';
import dashboardRouter from './routes/dashboardRouter.js';

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// VIEW ENGINE //
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// BODYPARSER //
app.use(express.urlencoded({ extended: false }));

// EXPRESS SESSION //
app.use(
    session({
        secret: 'medicareSecret',
        resave: false,
        saveUninitialized: false,
    })
);

// PASSPORT //
app.use(passport.initialize());
app.use(passport.session());

// FLASH //
app.use(flash());

// STYLESHEETS //
app.use(express.static(path.join(__dirname, 'public')));

// ROLE //
app.use((req, res, next) => {
    res.locals.userRole = req.user?.role || null; // falls req.user vorhanden
    next();
});

// ROUTES //
app.use('/', indexRouter);
app.use('/login', loginRouter);
app.use('/dashboard', dashboardRouter);
app.use('/patient', patientRouter);
app.use('/pflegeheim', pflegeheimRouter);
app.use('/verwaltung', verwaltungRouter);
app.use('/pflegekraft', pflegekraftRouter);

// SERVER //
const PORT = process.env.PORT || 35179;
app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
