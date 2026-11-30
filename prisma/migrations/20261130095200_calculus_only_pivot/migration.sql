-- Pivot ke Calculus Index: hapus OHI-S/debris permanen.
-- WARNING: destructive migration. Data debris/OHI-S (termasuk riwayat) akan hilang.
-- Backfill hanya untuk PatientVisit.calculus_index dari pemeriksaan final tanggal yang sama.

-- DropIndex
DROP INDEX "patients_ohis_category_idx";

-- AlterTable
ALTER TABLE "examination_index_scores" DROP COLUMN "debris_value";

-- AlterTable
ALTER TABLE "examinations" DROP COLUMN "debris_index",
DROP COLUMN "ohis_category",
DROP COLUMN "ohis_score";

-- AlterTable
ALTER TABLE "patient_monitorings" DROP COLUMN "baseline_debris_index",
DROP COLUMN "baseline_ohis_score";

-- AlterTable
ALTER TABLE "patient_visits" DROP COLUMN "ohis_score",
ADD COLUMN     "calculus_index" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "patients" DROP COLUMN "debris_index",
DROP COLUMN "ohis_category",
DROP COLUMN "ohis_score";

-- DropEnum
DROP TYPE "OhisCategory";

-- CreateIndex
CREATE INDEX "patients_calculus_index_idx" ON "patients"("calculus_index");

-- Normalisasi rencana tindakan lama menjadi kode yang didukung.
UPDATE "examinations" SET "plan_of_action" = COALESCE((
  SELECT array_agg(DISTINCT CASE
    WHEN x ILIKE '%scaling%' THEN 'scaling'
    WHEN x ILIKE '%edukasi%' OR x ILIKE '%menyikat%' THEN 'edukasi'
  END) FILTER (WHERE x ILIKE '%scaling%' OR x ILIKE '%edukasi%' OR x ILIKE '%menyikat%')
  FROM unnest("plan_of_action") AS x
), ARRAY[]::text[]);

-- Backfill skor CI pada kunjungan dari pemeriksaan final pada tanggal yang sama.
UPDATE "patient_visits" pv SET "calculus_index" = e."calculus_index"
FROM (SELECT DISTINCT ON ("patient_id","exam_date") "patient_id","exam_date","calculus_index"
      FROM "examinations" WHERE status='final' ORDER BY "patient_id","exam_date","created_at" DESC) e
WHERE e."patient_id"=pv."patient_id" AND e."exam_date"=pv."visit_date";
