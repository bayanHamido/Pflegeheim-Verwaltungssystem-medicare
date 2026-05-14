-- Gesundheitsparameter Initialisieren
CREATE OR REPLACE FUNCTION createGesundheitsparamter()
    RETURNS TRIGGER AS
$$
BEGIN
    INSERT INTO gesundheitsparameter (pid)
    VALUES (new.pid);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Verfügbare Pflegekräfte zurückgeben. Maximal 24 Patienten pro Pflegekraft
CREATE OR REPLACE FUNCTION getAvailPflegekraft(p_phid INT)
    RETURNS INT AS
$$
DECLARE
    result RECORD;
BEGIN
    LOCK TABLE pflegekraft IN SHARE ROW EXCLUSIVE MODE;

    SELECT pk.pkid, COUNT(p.*) AS cnt
    INTO result
    FROM pflegekraft pk
             LEFT JOIN patient p
                       ON p.pkid = pk.pkid
                           AND p.phid = p_phid
    WHERE pk.phid = p_phid
    GROUP BY pk.pkid
    HAVING COUNT(p.*) < 24
    ORDER BY cnt
    LIMIT 1;

    RETURN result.pkid;
END;
$$ LANGUAGE plpgsql;

-- Pflegekraft einem nicht zugewiesenen Patienten zuweisen
CREATE OR REPLACE FUNCTION assignPflegekraft(p_id INT)
    RETURNS VOID AS
$$
DECLARE
    rec RECORD;
    nid INT;
BEGIN
    SELECT pid, pkid, phid
    INTO rec
    FROM patient
    WHERE pid = p_id;

    IF rec.pkid IS NULL THEN
        nid := getAvailPflegekraft(rec.phid);
        UPDATE patient
        SET pkid = nid
        WHERE pid = p_id;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Alle nicht zugewiesenen Patienten Pflegekräften zuweisen
CREATE OR REPLACE FUNCTION assignPatienten()
    RETURNS VOID AS
$$
DECLARE
    rec RECORD;
BEGIN
    FOR rec IN
        SELECT pid FROM patient WHERE pkid IS NULL ORDER BY pid
        LOOP
            PERFORM assignPflegekraft(rec.pid);
        END LOOP;
END;
$$ LANGUAGE plpgsql;

-- TRIGGER Funktion: entferne gelöschte Pflegekraft von Patienten
CREATE OR REPLACE FUNCTION unassignDeletedPflegekraft()
    RETURNS TRIGGER AS
$$
BEGIN
    UPDATE patient
    SET pkid = NULL
    WHERE pkid = OLD.pkid;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- TRIGGER Funktion: Weise nicht zugewiesenen Patienten bei INSERT oder UPDATE Pflegekräfte zu.
CREATE OR REPLACE FUNCTION trgPatientBefore_fn()
    RETURNS TRIGGER AS
$$
DECLARE
    available_pk INT;
BEGIN
    IF (TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.pkid IS NULL))
        AND NEW.pkid IS NULL THEN
        available_pk := getAvailPflegekraft(NEW.phid);
        NEW.pkid := available_pk;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- TRIGGER Funktion: Wenn Patienten gelöscht werden (DELETE), weise freigewordene Kapazitäten neu zu.
CREATE OR REPLACE FUNCTION trgPatientDel_fn()
    RETURNS TRIGGER AS
$$
BEGIN
    PERFORM assignPatienten();
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- TRIGGER Funktion: Wenn Pflegekräfte eingefügt werden, weise Patienten zu.
CREATE OR REPLACE FUNCTION trgPflegekraftMod_fn()
    RETURNS TRIGGER AS
$$
BEGIN
    PERFORM assignPatienten();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- TRIGGER Funktion: Weise Patienten zu, wenn Pflegekraft gelöscht wird.
CREATE OR REPLACE FUNCTION trgPflegekraftDel_fn()
    RETURNS TRIGGER AS
$$
BEGIN
    PERFORM assignPatienten();
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- TRIGGER (Zuweisung obiger Funktionen zu den jeweiligen Triggern)
-- vor INSERT oder UPDATE von Patienten
DROP TRIGGER IF EXISTS triggerPatientAssign ON patient;
CREATE TRIGGER triggerPatientAssign
    BEFORE INSERT OR UPDATE
    ON patient
    FOR EACH ROW
EXECUTE FUNCTION trgPatientBefore_fn();

-- nach DELETE von Patienten
DROP TRIGGER IF EXISTS triggerPatientDelete ON patient;
CREATE TRIGGER triggerPatientDelete
    AFTER DELETE
    ON patient
    FOR EACH STATEMENT
EXECUTE FUNCTION trgPatientDel_fn();

-- nach INSERT von Pflegekräften
DROP TRIGGER IF EXISTS triggerPflegekraftInsert ON pflegekraft;
CREATE TRIGGER triggerPflegekraftInsert
    AFTER INSERT
    ON pflegekraft
    FOR EACH ROW
EXECUTE FUNCTION trgPflegekraftMod_fn();

-- entfernen der PKID bei Patienten, wenn Pflegekräfte das Heim wechseln.
CREATE OR REPLACE FUNCTION unassignOnHeimwechsel()
    RETURNS TRIGGER AS
$$
BEGIN
    IF OLD.phid IS DISTINCT FROM NEW.phid THEN
        UPDATE patient
        SET pkid = NULL
        WHERE pkid = OLD.pkid;
        PERFORM assignPatienten();
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS triggerPflegekraftUpdate ON pflegekraft;
CREATE TRIGGER triggerPflegekraftUpdate
    AFTER UPDATE OF phid
    ON pflegekraft
    FOR EACH ROW
EXECUTE FUNCTION unassignOnHeimwechsel();

-- vor DELETE von Pflegekräften: entferne zugewiesene Patienten
DROP TRIGGER IF EXISTS triggerPflegekraftDelete ON pflegekraft;
CREATE TRIGGER triggerPflegekraftDelete
    BEFORE DELETE
    ON pflegekraft
    FOR EACH ROW
EXECUTE FUNCTION unassignDeletedPflegekraft();

-- nach DELETE von Pflegekräften: weise Patienten neu zu.
DROP TRIGGER IF EXISTS triggerPflegekraftDeleteAfter ON pflegekraft;
CREATE TRIGGER triggerPflegekraftDeleteAfter
    AFTER DELETE
    ON pflegekraft
    FOR EACH STATEMENT
EXECUTE FUNCTION trgPflegekraftDel_fn();

-- Erstelle Gesundheitsparameter für jeden Patienten.
DROP TRIGGER IF EXISTS triggerGesundheitsparameter ON patient;
CREATE TRIGGER triggerGesundheitsparameter
    AFTER INSERT
    ON patient
    FOR EACH ROW
EXECUTE FUNCTION createGesundheitsparamter();
