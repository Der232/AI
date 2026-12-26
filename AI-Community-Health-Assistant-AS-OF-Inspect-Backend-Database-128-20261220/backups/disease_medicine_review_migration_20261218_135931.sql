BEGIN;

ALTER TABLE disease_medicine_mappings
    ADD COLUMN IF NOT EXISTS review_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    ADD COLUMN IF NOT EXISTS evidence_source TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS clinical_rationale TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS review_notes TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS reviewed_by_doctor_profile_id VARCHAR(36) NULL,
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE disease_medicine_mappings
SET review_status = 'pending'
WHERE review_status IS NULL OR review_status NOT IN ('pending', 'approved', 'rejected');

ALTER TABLE disease_medicine_mappings
    ALTER COLUMN review_status SET DEFAULT 'pending',
    ALTER COLUMN review_status SET NOT NULL,
    ALTER COLUMN evidence_source SET DEFAULT '',
    ALTER COLUMN evidence_source SET NOT NULL,
    ALTER COLUMN clinical_rationale SET DEFAULT '',
    ALTER COLUMN clinical_rationale SET NOT NULL,
    ALTER COLUMN review_notes SET DEFAULT '',
    ALTER COLUMN review_notes SET NOT NULL,
    ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP,
    ALTER COLUMN created_at SET NOT NULL,
    ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP,
    ALTER COLUMN updated_at SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'ck_disease_medicine_review_status'
          AND conrelid = 'disease_medicine_mappings'::regclass
    ) THEN
        ALTER TABLE disease_medicine_mappings
            ADD CONSTRAINT ck_disease_medicine_review_status
            CHECK (review_status IN ('pending', 'approved', 'rejected'));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'fk_disease_medicine_reviewed_by_doctor_profile'
          AND conrelid = 'disease_medicine_mappings'::regclass
    ) THEN
        ALTER TABLE disease_medicine_mappings
            ADD CONSTRAINT fk_disease_medicine_reviewed_by_doctor_profile
            FOREIGN KEY (reviewed_by_doctor_profile_id)
            REFERENCES doctor_profiles (id);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS ix_disease_medicine_mappings_review_status
    ON disease_medicine_mappings (review_status);

COMMIT;
