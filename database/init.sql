DROP TABLE IF EXISTS verwaltung;
DROP TABLE IF EXISTS pflegeheim CASCADE;
DROP TABLE IF EXISTS pflegekraft CASCADE;
DROP TABLE IF EXISTS patient CASCADE;
DROP TABLE IF EXISTS gesundheitsparameter;

CREATE TABLE verwaltung
(
    vid          SERIAL PRIMARY KEY,
    vorname      VARCHAR(30)  NOT NULL,
    name         VARCHAR(30)  NOT NULL,
    geburtsdatum DATE         NOT NULL,
    password     VARCHAR(256) NOT NULL
);

CREATE TABLE pflegeheim
(
    phid SERIAL PRIMARY KEY,
    name VARCHAR(100),
    ort  VARCHAR(100)
);

CREATE TABLE pflegekraft
(
    pkid         SERIAL PRIMARY KEY,
    phid         INTEGER REFERENCES pflegeheim (phid) ON DELETE CASCADE,
    vorname      VARCHAR(30)  NOT NULL,
    name         VARCHAR(30)  NOT NULL,
    geburtsdatum DATE         NOT NULL,
    password     VARCHAR(256) NOT NULL
);

CREATE TABLE patient
(
    pid          SERIAL PRIMARY KEY,
    phid         INTEGER      NOT NULL REFERENCES pflegeheim (phid) ON DELETE CASCADE,
    pkid         INTEGER REFERENCES pflegekraft (pkid) ON DELETE SET NULL,
    vorname      VARCHAR(30)  NOT NULL,
    name         VARCHAR(30)  NOT NULL,
    geburtsdatum DATE         NOT NULL,
    raumnummer   INTEGER,
    password     VARCHAR(256) NOT NULL
);

CREATE TABLE gesundheitsparameter
(
    pid           INTEGER PRIMARY KEY REFERENCES patient (pid) ON DELETE CASCADE,
    b_systolisch  INTEGER       NOT NULL DEFAULT 0,
    b_diastolisch INTEGER       NOT NULL DEFAULT 0,
    puls          INTEGER       NOT NULL DEFAULT 0,
    temperatur    NUMERIC(3, 1) NOT NULL DEFAULT 0
);


