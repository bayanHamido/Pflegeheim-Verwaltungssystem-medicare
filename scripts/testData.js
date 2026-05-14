/*
 * Datei: testData.js
 * Füllt die Datenbank mit Test Daten
 */

import bcrypt from 'bcryptjs';
import {
    createVerwaltung,
    createPflegeheim,
    createPatient,
    createPflegekraft,
    updateGesundheitsparameter,
} from '../database/psqlFunctions.js';
import { faker } from '@faker-js/faker';

const numVerwaltung = 8;
const numPflegekraefte = 39;
const numPatienten = 1000;

async function testData() {
    // Verwaltung
    // Hauptadmin
    let hashAdmin = await bcrypt.hash('admin', 10);
    await createVerwaltung('admin', 'admin', '2025-06-17', hashAdmin);

    // 2. Testadmin
    hashAdmin = await bcrypt.hash('Bayan', 10);
    await createVerwaltung('Bayan', 'Hamido', '2003-02-19', hashAdmin);

    // weitere Admins
    for (let i = 0; i < numVerwaltung; i++) {
        const vorname = faker.person.firstName();
        const name = faker.person.lastName();
        const datum = faker.date
            .between({ from: '2000-01-01', to: new Date() })
            .toISOString()
            .slice(0, 10);
        const hash = await bcrypt.hash(vorname, 10);
        await createVerwaltung(vorname, name, datum, hash);
    }

    // Pflegeheime
    await createPflegeheim('ambulante Betreuung', 'Deutschland');
    await createPflegeheim('Sonnenblumen', 'Krefeld');
    await createPflegeheim('Amaryllis', 'Mönchengladbach');
    await createPflegeheim('Margeriten', 'Köln');
    await createPflegeheim('Hyazinthen', 'Münster');

    // Pflegekräfte
    // 1. TestPfleger
    const hashPk = await bcrypt.hash('Max', 10);
    await createPflegekraft('Max', 'Mustermann', '2025-06-19', '2', hashPk);

    // weitere PK
    for (let pk = 0; pk < numPflegekraefte; pk++) {
        const vorname = faker.person.firstName();
        const nachname = faker.person.lastName();
        const geburt = faker.date
            .between({ from: '2000-01-01', to: Date.now() })
            .toISOString()
            .split('T')[0];
        const phid = faker.number.int({ min: 1, max: 5 }).toString();
        const hash = await bcrypt.hash(vorname, 10);
        await createPflegekraft(vorname, nachname, geburt, phid, hash);
    }

    // Patienten
    for (let p = 0; p < numPatienten; p++) {
        const vorname = faker.person.firstName();
        const nachname = faker.person.lastName();
        const geburt = faker.date
            .between({ from: '2000-01-01', to: Date.now() })
            .toISOString()
            .split('T')[0];
        const raum = faker.number.int({ min: 1, max: 100 }).toString();
        const phid = faker.number.int({ min: 1, max: 5 }).toString();
        const hash = await bcrypt.hash(vorname, 10);
        await createPatient(vorname, nachname, geburt, raum, phid, hash);
    }

    // 5) Gesundheitsparameter
    for (let i = 0; i <= numPatienten; i++) {
        const dia = String(faker.number.int({ min: 60, max: 111 }));
        const sys = String(faker.number.int({ min: 90, max: 181 }));
        const puls = String(faker.number.int({ min: 40, max: 131 }));
        const temp = String(faker.number.int({ min: 36, max: 41 }).toString());
        await updateGesundheitsparameter(dia, sys, puls, temp, String(i));
    }

    console.log('Testdaten erstellt!');
    process.exit(0);
}

testData().catch((err) => {
    console.error(err);
    process.exit(1);
});
